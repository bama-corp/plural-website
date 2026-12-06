import type { IncomingMessage, ServerResponse } from 'http';
import {
  appDownloadFallback,
  resolveAppDirectUrl,
} from '../../src/lib/mediafireDirect';

type VercelRequest = IncomingMessage & {
  query?: { platform?: string | string[] };
};

export default async function handler(req: VercelRequest, res: ServerResponse) {
  const raw = req.query?.platform;
  const platform = Array.isArray(raw) ? raw[0] : raw ?? '';
  const direct = await resolveAppDirectUrl(platform);

  res.statusCode = 302;
  res.setHeader('Location', direct ?? appDownloadFallback(platform));
  res.setHeader('Cache-Control', 'no-store');
  res.end();
}
