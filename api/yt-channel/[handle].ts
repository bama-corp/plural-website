import type { IncomingMessage, ServerResponse } from 'http';
import { loadChannelMarkup } from '../../src/lib/youtubeChannelProxy';

type VercelRequest = IncomingMessage & {
  query?: { handle?: string | string[] };
};

const handleFromUrl = (url?: string) => {
  const match = url?.match(/\/api\/yt-channel\/([^/?]+)/);
  return match ? decodeURIComponent(match[1]) : '';
};

export default async function handler(req: VercelRequest, res: ServerResponse) {
  const raw = req.query?.handle;
  const fromQuery = Array.isArray(raw) ? raw[0] : raw ?? '';
  const handle = fromQuery || handleFromUrl(req.url);

  try {
    const body = await loadChannelMarkup(handle);
    if (!body) {
      res.statusCode = 502;
      res.setHeader('Cache-Control', 'no-store');
      res.end();
      return;
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.end(body);
  } catch {
    res.statusCode = 502;
    res.setHeader('Cache-Control', 'no-store');
    res.end();
  }
}
