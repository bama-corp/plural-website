export const APP_DOWNLOAD_PAGES = {
  windows: 'https://www.mediafire.com/file/pgaewnm5b3acs01/PLURA_Setup_0.1.0.exe/file',
  android: 'https://www.mediafire.com/file/jlu2epymzdxpbse/PLURA.apk/file',
} as const;

export type AppDownloadPlatform = keyof typeof APP_DOWNLOAD_PAGES;

const CDN_RE = /https:\/\/download\d*\.mediafire\.com\/[^\s"'<>]+/i;
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const decodeUrl = (value: string) => value.replace(/&amp;/g, '&');

export const isAppDownloadPlatform = (value: string): value is AppDownloadPlatform =>
  value === 'windows' || value === 'android';

export function extractMediafireDirectUrl(html: string): string | null {
  const button = html.match(
    /href="(https:\/\/download[^"]+)"[^>]*id="downloadButton"|id="downloadButton"[^>]*href="(https:\/\/download[^"]+)"/i
  );
  const fromButton = button?.[1] || button?.[2];
  if (fromButton && CDN_RE.test(fromButton)) return decodeUrl(fromButton);

  const scrambled = html.match(/data-scrambled-url="([^"]+)"/i)?.[1];
  if (scrambled) {
    try {
      const decoded = Buffer.from(scrambled, 'base64').toString('utf8');
      if (CDN_RE.test(decoded)) return decoded;
    } catch {
      /* ignore malformed payload */
    }
  }

  const any = html.match(CDN_RE);
  return any ? decodeUrl(any[0]) : null;
}

export async function resolveAppDirectUrl(platform: string): Promise<string | null> {
  if (!isAppDownloadPlatform(platform)) return null;

  const response = await fetch(APP_DOWNLOAD_PAGES[platform], {
    headers: { 'User-Agent': BROWSER_UA, Accept: 'text/html' },
    redirect: 'follow',
  });
  if (!response.ok) return null;

  return extractMediafireDirectUrl(await response.text());
}

export const appDownloadFallback = (platform: string) =>
  isAppDownloadPlatform(platform) ? APP_DOWNLOAD_PAGES[platform] : '/app';
