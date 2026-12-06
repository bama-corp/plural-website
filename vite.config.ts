import type { IncomingMessage, ServerResponse } from 'http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import {
  appDownloadFallback,
  resolveAppDirectUrl,
} from './src/lib/mediafireDirect';
import { loadChannelMarkup } from './src/lib/youtubeChannelProxy';

const appDownloadPlugin = (): Plugin => {
  const handle = async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const channel = req.url?.match(/^\/api\/yt-channel\/([^/?]+)\/?(?:\?.*)?$/);
    if (channel) {
      try {
        const latest = new URL(req.url ?? '', 'http://localhost').searchParams.get('latest') === '1';
        const body = await loadChannelMarkup(decodeURIComponent(channel[1]), latest);
        if (!body) {
          res.statusCode = 502;
          res.setHeader('Cache-Control', 'no-store');
          res.end();
          return;
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(body);
      } catch {
        res.statusCode = 502;
        res.setHeader('Cache-Control', 'no-store');
        res.end();
      }
      return;
    }

    const match = req.url?.match(/^\/api\/app\/(windows|android)\/?(?:\?.*)?$/);
    if (!match) {
      next();
      return;
    }

    const platform = match[1];
    try {
      const direct = await resolveAppDirectUrl(platform);
      res.statusCode = 302;
      res.setHeader('Location', direct ?? appDownloadFallback(platform));
      res.setHeader('Cache-Control', 'no-store');
      res.end();
    } catch {
      res.statusCode = 302;
      res.setHeader('Location', appDownloadFallback(platform));
      res.setHeader('Cache-Control', 'no-store');
      res.end();
    }
  };

  return {
    name: 'app-download',
    configureServer(server) {
      server.middlewares.use(handle);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handle);
    },
  };
};

const devSecurityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), appDownloadPlugin()],
  server: {
    port: 3000,
    open: true,
    headers: devSecurityHeaders,
    hmr: {
      overlay: false,
    },
    proxy: {
      '/api/youtube-channel': {
        target: 'https://www.youtube.com',
        changeOrigin: true,
        rewrite: () => '/@ingresso-com',
      },
    },
  },
  preview: {
    headers: devSecurityHeaders,
    proxy: {
      '/api/youtube-channel': {
        target: 'https://www.youtube.com',
        changeOrigin: true,
        rewrite: () => '/@ingresso-com',
      },
    },
  },
  build: {
    assetsDir: 'assets',
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        assetFileNames: assetInfo => {
          const name = assetInfo.names?.[0] ?? assetInfo.name ?? '';

          if (/^(favicon|icon-).*\.(ico|png)$/i.test(name)) {
            return `[name][extname]`;
          }

          if (/\.(png|jpe?g|svg|gif|tiff|bmp)$/i.test(name)) {
            return `images/[name]-[hash][extname]`;
          }

          if (/\.css$/i.test(name)) {
            return `css/[name]-[hash][extname]`;
          }
          return `assets/[name]-[hash][extname]`;
        },
        chunkFileNames: 'js/[name]-[hash].js',
        entryFileNames: 'js/[name]-[hash].js',
        manualChunks: {
          vendor: ['react', 'react-dom'],
          ui: ['framer-motion', 'lucide-react'],
        },
      },
    },
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'framer-motion', 'lucide-react'],
  },
});
