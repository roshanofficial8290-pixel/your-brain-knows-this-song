import { createFileRoute } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import { PlayerCard } from "@/components/PlayerCard";
import { NostalgiaBar } from "@/components/NostalgiaBar";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Your Brain Knows This Song — Nostalgic Listening Room" },
      {
        name: "description",
        content:
          "A warm, cinematic listening room. Press play and let the songs your brain already remembers drift through a sunlit evening.",
      },
      { property: "og:title", content: "Your Brain Knows This Song" },
      {
        property: "og:description",
        content:
          "A warm, cinematic listening room for the songs your brain already remembers.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <main className="grain relative min-h-screen w-full overflow-hidden bg-background">
      <img
        src="/sunset-room.png"
        alt="Sunset light filling a nostalgic living room with a vintage television"
        className="absolute inset-0 size-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-background/55 via-background/25 to-background/85" />

      <div className="relative z-10 flex min-h-screen flex-col items-center justify-between px-5 py-7 sm:px-8 sm:py-10">
        <header className="absolute inset-x-0 top-0 flex items-center justify-between px-5 pt-5 sm:px-8 sm:pt-7">
          <span className="nostalgia-mark">nostalgia.</span>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Favourite" className="ambient-control" title="Favourite">♡</button>
            <button type="button" aria-label="Menu" className="ambient-control menu-dots" title="Menu"><span /><span /><span /></button>
          </div>
        </header>

        <div className="pointer-events-none absolute inset-0 nostalgia-dust" aria-hidden="true" />

        <div className="flex flex-1 items-center justify-center pt-10 sm:pt-14 mobile-title-position">
          <h1 className="text-center font-display leading-[0.95] text-foreground drop-shadow-[0_4px_30px_rgba(0,0,0,0.55)]">
            <span className="block text-[13vw] tracking-[0.04em] sm:text-6xl md:text-7xl lg:text-8xl">
              YOUR BRAIN
            </span>
            <span className="mt-1 block text-[8vw] tracking-[0.16em] text-foreground/85 sm:text-4xl md:text-5xl lg:text-6xl">
              KNOWS THIS SONG
            </span>
            <span className="title-ornament" aria-hidden="true"><i /><b>♡</b><i /></span>
          </h1>
        </div>

        <div className="flex w-full justify-center pb-1 sm:pb-2">
          <ClientOnly
            fallback={<div className="h-[188px] w-full max-w-xl rounded-2xl glass-card" />}
          >
            <div className="player-stack">
              <NostalgiaBar />
              <PlayerCard />
            </div>
          </ClientOnly>
        </div>

        <div className="scroll-hint" aria-hidden="true">⌄</div>
      </div>
    </main>
  );
}
