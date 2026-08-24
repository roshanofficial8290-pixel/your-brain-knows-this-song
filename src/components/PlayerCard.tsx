import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Heart,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  RotateCcw,
  Shuffle,
  SkipBack,
  SkipForward,
} from "lucide-react";

const PLAYLIST_ID = "PLMlPSgXuvu2c";
const READY_TIMEOUT_MS = 12_000;

type Track = { title: string; artist: string; videoId: string };
type Status = "loading" | "ready" | "error";

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

function loadYouTubeApi(): Promise<any> {
  return new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(window.YT);
    };
    if (!document.getElementById("yt-iframe-api")) {
      const s = document.createElement("script");
      s.id = "yt-iframe-api";
      s.src = "https://www.youtube.com/iframe_api";
      s.onerror = () => reject(new Error("Could not load the YouTube player"));
      document.head.appendChild(s);
    }
  });
}

function fmt(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function splitTitle(raw: string, author: string): { title: string; artist: string } {
  const cleaned = raw.replace(/\s*[([][^)\]]*(official|video|audio|lyrics)[^)\]]*[)\]]/gi, "").trim();
  const parts = cleaned.split(/\s+[-–—|:]\s+/).map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) {
    return { title: parts[0] ?? cleaned, artist: parts.slice(1).join(" · ") };
  }
  return { title: cleaned, artist: author.replace(/\s*-\s*Topic$/i, "").trim() };
}

export function PlayerCard() {
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [track, setTrack] = useState<Track>({ title: "", artist: "", videoId: "" });
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<"off" | "all" | "one">("off");
  const [liked, setLiked] = useState<Record<string, boolean>>({});

  const syncTrack = useCallback(() => {
    const p = playerRef.current;
    if (!p?.getVideoData) return;
    const data = p.getVideoData();
    if (!data?.video_id) return;
    const { title, artist } = splitTitle(data.title ?? "", data.author ?? "");
    setTrack({ title: title || "Untitled", artist: artist || "Unknown artist", videoId: data.video_id });
  }, []);

  useEffect(() => {
    let cancelled = false;
    let interval: ReturnType<typeof setInterval>;
    const timeout = setTimeout(() => {
      if (!cancelled) setStatus((s) => (s === "loading" ? "error" : s));
    }, READY_TIMEOUT_MS);

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !hostRef.current || !YT?.Player) {
          if (!cancelled) setStatus("error");
          return;
        }
        playerRef.current = new YT.Player(hostRef.current, {
          height: "1",
          width: "1",
          playerVars: {
            listType: "playlist",
            list: PLAYLIST_ID,
            playsinline: 1,
            controls: 0,
            modestbranding: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (cancelled) return;
              setStatus("ready");
              syncTrack();
              interval = setInterval(() => {
                const p = playerRef.current;
                if (!p?.getCurrentTime) return;
                setPosition(p.getCurrentTime() ?? 0);
                setDuration(p.getDuration() ?? 0);
              }, 500);
            },
            onError: (e: any) => {
              // 101/150 = embedding disabled for that video: skip it instead of failing.
              if (e?.data === 101 || e?.data === 150) {
                playerRef.current?.nextVideo?.();
                return;
              }
              if (!cancelled) setStatus("error");
            },
            onStateChange: (e: any) => {
              const YTS = window.YT?.PlayerState;
              setPlaying(e.data === YTS?.PLAYING);
              if (e.data === YTS?.PLAYING || e.data === YTS?.CUED) syncTrack();
              if (e.data === YTS?.ENDED) {
                const p = playerRef.current;
                if (repeatMode === "one") p?.seekTo(0, true), p?.playVideo();
                else p?.nextVideo();
              }
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      clearInterval(interval!);
      playerRef.current?.destroy?.();
      playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncTrack, attempt]);

  useEffect(() => {
    playerRef.current?.setShuffle?.(shuffle);
  }, [shuffle]);

  useEffect(() => {
    playerRef.current?.setLoop?.(repeatMode === "all");
  }, [repeatMode]);

  const retry = () => {
    setStatus("loading");
    setPlaying(false);
    setPosition(0);
    setDuration(0);
    setTrack({ title: "", artist: "", videoId: "" });
    setAttempt((a) => a + 1);
  };

  const toggle = () => {
    const p = playerRef.current;
    if (!p) return;
    playing ? p.pauseVideo() : p.playVideo();
  };

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const p = playerRef.current;
    if (!p || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    p.seekTo(ratio * duration, true);
    setPosition(ratio * duration);
  };

  const loading = status === "loading";
  const errored = status === "error";
  const progress = duration ? (position / duration) * 100 : 0;
  const art = track.videoId
    ? `https://i.ytimg.com/vi/${track.videoId}/hqdefault.jpg`
    : undefined;
  const isLiked = !!liked[track.videoId];

  const host = (
    <div aria-hidden className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0">
      <div ref={hostRef} />
    </div>
  );

  if (errored) {
    return (
      <div
        role="alert"
        className="glass-card w-full max-w-xl rounded-2xl p-6 text-center sm:p-7"
      >
        {host}
        <AlertTriangle className="mx-auto size-6 text-accent" aria-hidden />
        <p className="mt-3 font-display text-xl tracking-wide text-foreground">
          The music couldn’t start
        </p>
        <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed tracking-[0.08em] text-muted-foreground">
          YouTube playback is unavailable right now — this can happen offline or when the
          player is blocked. Give it another try.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs uppercase tracking-[0.18em] text-accent-foreground transition-transform hover:scale-105"
          >
            <RotateCcw className="size-4" aria-hidden />
            Try again
          </button>
          <a
            href={`https://www.youtube.com/playlist?list=${PLAYLIST_ID}`}
            target="_blank"
            rel="noreferrer"
            className="text-xs uppercase tracking-[0.18em] text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
          >
            Open on YouTube
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card w-full max-w-xl rounded-2xl p-3.5 sm:p-5 mobile-player-card" aria-busy={loading}>
      {host}

      <div className="flex items-center gap-4">
        <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-foreground/10 sm:size-20">
          {loading && <span className="absolute inset-0 animate-pulse bg-foreground/10" />}
          {art && (
            <img
              src={art}
              alt={`Album artwork for ${track.title}`}
              className="size-full object-cover"
              loading="lazy"
            />
          )}
        </div>

        <div className="min-w-0 flex-1">
          {loading ? (
            <div className="space-y-2">
              <span className="block h-4 w-2/3 animate-pulse rounded-full bg-foreground/15" />
              <span className="block h-2.5 w-1/3 animate-pulse rounded-full bg-foreground/10" />
            </div>
          ) : (
            <>
              <p className="truncate font-display text-base leading-tight tracking-wide text-foreground sm:text-xl">
                {track.title || "Ready to play"}
              </p>
              <p className="mt-0.5 truncate text-xs uppercase tracking-[0.18em] text-muted-foreground">
                {track.artist || "Press play to begin"}
              </p>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label={isLiked ? "Remove from favourites" : "Add to favourites"}
          aria-pressed={isLiked}
          disabled={loading || !track.videoId}
          onClick={() => setLiked((l) => ({ ...l, [track.videoId]: !l[track.videoId] }))}
          className="ctl disabled:opacity-40"
        >
          <Heart className="size-5" fill={isLiked ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="mt-3 sm:mt-4">
        <div
          role="progressbar"
          aria-label="Playback progress"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(position)}
          onClick={loading ? undefined : seek}
          className={`group h-1.5 w-full rounded-full bg-foreground/15 ${
            loading ? "animate-pulse" : "cursor-pointer"
          }`}
        >
          <div
            className="relative h-full rounded-full bg-accent transition-[width] duration-300"
            style={{ width: `${loading ? 0 : progress}%` }}
          >
            <span className="absolute -right-1 top-1/2 size-2.5 -translate-y-1/2 rounded-full bg-accent opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
        </div>
        <div className="mt-1.5 flex justify-between text-[10px] tracking-[0.14em] text-muted-foreground">
          <span>{loading ? "—:—" : fmt(position)}</span>
          <span>{loading ? "—:—" : fmt(duration)}</span>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-center gap-1 sm:mt-3 sm:gap-4">
        <button
          type="button"
          aria-label="Shuffle"
          aria-pressed={shuffle}
          disabled={loading}
          onClick={() => setShuffle((s) => !s)}
          className={`${shuffle ? "ctl ctl-active" : "ctl"} disabled:opacity-40`}
        >
          <Shuffle className="size-4" />
        </button>
        <button
          type="button"
          aria-label="Previous track"
          disabled={loading}
          onClick={() => playerRef.current?.previousVideo()}
          className="ctl disabled:opacity-40"
        >
          <SkipBack className="size-5" />
        </button>
        <button
          type="button"
          aria-label={loading ? "Loading player" : playing ? "Pause" : "Play"}
          onClick={toggle}
          disabled={loading}
          className="ctl-primary"
        >
          {loading ? (
            <Loader2 className="size-6 animate-spin" />
          ) : playing ? (
            <Pause className="size-6" />
          ) : (
            <Play className="size-6" />
          )}
        </button>
        <button
          type="button"
          aria-label="Next track"
          disabled={loading}
          onClick={() => playerRef.current?.nextVideo()}
          className="ctl disabled:opacity-40"
        >
          <SkipForward className="size-5" />
        </button>
        <button
          type="button"
          aria-label={`Repeat: ${repeatMode}`}
          disabled={loading}
          onClick={() =>
            setRepeatMode((m) => (m === "off" ? "all" : m === "all" ? "one" : "off"))
          }
          className={`${repeatMode !== "off" ? "ctl ctl-active" : "ctl"} disabled:opacity-40`}
        >
          {repeatMode === "one" ? <Repeat1 className="size-4" /> : <Repeat className="size-4" />}
        </button>
      </div>

      <p aria-live="polite" className="sr-only">
        {loading ? "Loading the playlist" : `Now playing ${track.title}`}
      </p>
    </div>
  );
}
