import { useEffect, useRef, useState } from 'react';
import {
  HERO_VIDEO_TTL_MS,
  INGRESSO_UPLOADS_PLAYLIST_ID,
  freshHeroVideoId,
  heroVideoRefreshDelayMs,
  refreshHeroVideoId,
  resolveHeroVideoId,
  saveHeroVideoId,
} from '../lib/youtubeFeed';
import heroFallback from '../assets/videos/hero.webm';

type YTPlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  destroy: () => void;
  loadVideoById: (opts: string | { videoId: string }) => void;
  getVideoData?: () => { video_id?: string };
};

type YTNamespace = {
  Player: new (
    element: HTMLElement,
    options: {
      width: string | number;
      height: string | number;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayer }) => void;
        onStateChange?: (event: { data: number; target: YTPlayer }) => void;
      };
    }
  ) => YTPlayer;
};

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const YT_ENDED = 0;
const YT_PLAYING = 1;

const loadYouTubeApi = () =>
  new Promise<YTNamespace>(resolve => {
    if (window.YT?.Player) {
      resolve(window.YT);
      return;
    }

    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT) resolve(window.YT);
    };

    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  });

const YouTubeHeroBackground = () => {
  const frameRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const [youtubeReady, setYoutubeReady] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    const frame = frameRef.current;
    if (!mount || !frame) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let cancelled = false;
    let observer: IntersectionObserver | undefined;
    let refreshTimer: number | undefined;
    let currentId = freshHeroVideoId() ?? '';
    let usingPlaylist = !currentId;
    let playerReady = false;

    const applyVideo = (videoId: string | null) => {
      if (!videoId || videoId === currentId) return;
      currentId = videoId;
      usingPlaylist = false;
      saveHeroVideoId(videoId);
      if (!playerRef.current || !playerReady) return;
      playerRef.current.loadVideoById(videoId);
      playerRef.current.mute();
      playerRef.current.playVideo();
    };

    const pinPlaylistVideo = (player: YTPlayer) => {
      if (!usingPlaylist) return;
      const videoId = player.getVideoData?.().video_id ?? '';
      if (!/^[A-Za-z0-9_-]{11}$/.test(videoId)) return;
      applyVideo(videoId);
    };

    const checkForNewVideo = async (force = false) => {
      const next = force ? await refreshHeroVideoId() : await resolveHeroVideoId();
      if (!cancelled) applyVideo(next);
    };

    const scheduleNextCheck = () => {
      window.clearTimeout(refreshTimer);
      const wait = heroVideoRefreshDelayMs();
      refreshTimer = window.setTimeout(() => {
        void checkForNewVideo(true).then(() => {
          if (!cancelled) scheduleNextCheck();
        });
      }, wait > 0 ? wait : HERO_VIDEO_TTL_MS);
    };

    void checkForNewVideo().then(() => {
      if (!cancelled) scheduleNextCheck();
    });

    const setup = async () => {
      const YT = await loadYouTubeApi();
      if (cancelled || !mountRef.current) return;

      const player = new YT.Player(mountRef.current, {
        width: '100%',
        height: '100%',
        ...(usingPlaylist ? {} : { videoId: currentId }),
        playerVars: {
          autoplay: 1,
          mute: 1,
          controls: 0,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          ...(usingPlaylist
            ? { listType: 'playlist', list: INGRESSO_UPLOADS_PLAYLIST_ID }
            : { loop: 1, playlist: currentId }),
          fs: 0,
          disablekb: 1,
          iv_load_policy: 3,
          cc_load_policy: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: event => {
            playerReady = true;
            event.target.mute();
            if (currentId && !usingPlaylist) event.target.loadVideoById(currentId);
            event.target.playVideo();
          },
          onStateChange: event => {
            if (event.data === YT_PLAYING) {
              setYoutubeReady(true);
              pinPlaylistVideo(event.target);
            }
            if (event.data === YT_ENDED) {
              event.target.playVideo();
            }
          },
        },
      });

      if (cancelled) {
        player.destroy();
        return;
      }

      playerRef.current = player;

      observer = new IntersectionObserver(
        ([entry]) => {
          if (!playerRef.current) return;
          if (entry.isIntersecting) playerRef.current.playVideo();
          else playerRef.current.pauseVideo();
        },
        { threshold: 0.2 }
      );

      observer.observe(frame);
    };

    setup();

    return () => {
      cancelled = true;
      window.clearTimeout(refreshTimer);
      observer?.disconnect();
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      {!youtubeReady && (
        <video
          className="absolute inset-0 h-full w-full object-cover scale-105 grayscale contrast-110 brightness-110"
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
        >
          <source src={heroFallback} type="video/webm" />
        </video>
      )}

      <div
        ref={frameRef}
        className="absolute left-1/2 top-1/2 pointer-events-none grayscale contrast-110 brightness-110"
        style={{
          width: '177.78vh',
          height: '56.25vw',
          minWidth: '100%',
          minHeight: '100%',
          transform: 'translate(-50%, -50%) scale(1.35)',
        }}
      >
        <div ref={mountRef} className="h-full w-full" />
      </div>
    </div>
  );
};

export default YouTubeHeroBackground;
