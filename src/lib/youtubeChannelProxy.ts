const HANDLE_RE = /^[A-Za-z0-9._-]{2,40}$/;
const VIDEO_ID_RE = /[A-Za-z0-9_-]{11}/;
const FEATURED_ID_RE =
  /"channelVideoPlayerRenderer":\{"videoId":"([A-Za-z0-9_-]{11})"/;
const SHELF_VIDEO_RE =
  /"videoRenderer":\{"videoId":"([A-Za-z0-9_-]{11})"/g;
const ANY_VIDEO_RE = /"videoId":"([A-Za-z0-9_-]{11})"/g;
const CHANNEL_ID_RE = /"(?:channelId|externalId)":"(UC[A-Za-z0-9_-]{22})"/;
const RSS_VIDEO_RE = /<yt:videoId>([A-Za-z0-9_-]{11})<\/yt:videoId>/g;

const KNOWN_CHANNEL_IDS: Record<string, string> = {
  'ingresso-com': 'UC5XG4yYM-_DQ-3HPRuam76Q',
};

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const pushUnique = (ids: string[], id?: string) => {
  if (id && VIDEO_ID_RE.test(id) && !ids.includes(id)) ids.push(id);
};

const parsePageVideoIds = (html: string) => {
  const ids: string[] = [];
  pushUnique(ids, html.match(FEATURED_ID_RE)?.[1]);
  for (const match of html.matchAll(SHELF_VIDEO_RE)) pushUnique(ids, match[1]);
  for (const match of html.matchAll(ANY_VIDEO_RE)) pushUnique(ids, match[1]);
  return ids.slice(0, 12);
};

const toChannelMarkup = (ids: string[]) =>
  ids
    .map((id, index) =>
      index === 0
        ? `"channelVideoPlayerRenderer":{"videoId":"${id}"`
        : `"videoRenderer":{"videoId":"${id}"`
    )
    .join('\n');

const fetchText = async (url: string, timeoutMs = 4000) => {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': BROWSER_UA,
        'Accept-Language': 'pt-PT,pt;q=0.9,en;q=0.8',
        Cookie: 'CONSENT=YES+cb',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return '';
    return response.text();
  } catch {
    return '';
  }
};

async function videosFromRss(channelId: string) {
  const xml = await fetchText(
    `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`
  );
  const ids: string[] = [];
  for (const match of xml.matchAll(RSS_VIDEO_RE)) pushUnique(ids, match[1]);
  return ids.slice(0, 12);
}

/** Channel page markup the site already knows how to read. Empty when YouTube gives nothing. */
export async function loadChannelMarkup(handle: string): Promise<string> {
  const clean = decodeURIComponent(handle).replace(/^@/, '').trim();
  if (!HANDLE_RE.test(clean)) return '';

  const knownChannelId = KNOWN_CHANNEL_IDS[clean];
  const [page, rssIds] = await Promise.all([
    fetchText(`https://www.youtube.com/@${encodeURIComponent(clean)}`),
    knownChannelId ? videosFromRss(knownChannelId) : Promise.resolve([] as string[]),
  ]);
  let ids = parsePageVideoIds(page);

  if (!ids.length) {
    const channelId = page.match(CHANNEL_ID_RE)?.[1] ?? knownChannelId;
    ids = rssIds.length || !channelId || channelId === knownChannelId
      ? rssIds
      : await videosFromRss(channelId);
  }

  return ids.length ? toChannelMarkup(ids) : '';
}
