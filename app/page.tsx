import Link from 'next/link';
import { SuitIcon } from '@/games/aramazd/components/PlayingCard';
import { COLORS as ARAMAZD_COLORS } from '@/games/aramazd/engine';
import { GemIcon } from '@/games/splendor/components/art/GemIcon';
import { GEM_COLORS } from '@/games/splendor/engine';
import { listGames } from '@/platform/games/registry';
import { JoinCodeForm } from '@/components/online/JoinCodeForm';
import { RoomsMenu } from '@/components/platform/RoomsMenu';

const EXTERNAL_GAMES = [
  {
    title: 'Bang!',
    host: 'boardgamearena.com',
    url: 'https://en.boardgamearena.com/gamepanel?game=bang',
  },
  { title: '7 Wonders', host: '7wonders-online.com', url: 'https://play.7wonders-online.com/' },
];

export default function GalleryPage() {
  const games = listGames();

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-4xl flex-col items-center justify-center gap-10 px-6 py-12 text-center">
      <RoomsMenu />
      <header className="flex flex-col items-center gap-3">
        <p className="text-xs tracking-[0.25em] text-brass/80 uppercase">Peer-to-Peer Tabletop</p>
        <h1 className="font-display text-5xl font-semibold tracking-wide text-brass sm:text-6xl">
          John&apos;s Game Board
        </h1>
        <p className="max-w-xl font-display text-lg text-parchment/85">
          Pick a board game to host or play locally, or paste a room code to join a friend&apos;s
          table directly in your browser.
        </p>
      </header>

      <section aria-label="Available games" className="grid w-full gap-4 sm:grid-cols-2">
        {games.map((game) => (
          <Link
            key={game.id}
            href={`/${game.id}/`}
            className="group flex flex-col justify-between gap-4 rounded-2xl border border-brass/35 bg-felt-900/80 p-6 text-left shadow-xl transition-colors hover:border-brass hover:bg-felt-900"
          >
            <div className="flex flex-col gap-3">
              {game.id === 'splendor' && (
                <div aria-hidden="true" className="flex gap-2">
                  {GEM_COLORS.map((c) => (
                    <GemIcon key={c} color={c} size="1.5rem" />
                  ))}
                </div>
              )}
              {game.id === 'bazar-blot' && (
                <div aria-hidden="true" className="flex gap-2 text-2xl leading-none">
                  <span>♠</span>
                  <span className="text-[#e05252]">♥</span>
                  <span className="text-[#e05252]">♦</span>
                  <span>♣</span>
                </div>
              )}
              {game.id === 'pirate-king' && (
                <div aria-hidden="true" className="flex gap-2 text-2xl leading-none">
                  <span className="text-brass">👑</span>
                  <span>☠</span>
                  <span className="text-[#38bdf8]">⚓</span>
                  <span className="text-[#f87171]">⚔</span>
                </div>
              )}
              {game.id === 'aramazd' && (
                <div aria-hidden="true" className="flex gap-2">
                  {ARAMAZD_COLORS.map((c) => (
                    <SuitIcon key={c} color={c} detail className="size-6" />
                  ))}
                </div>
              )}
              <div>
                <h2 className="font-display text-2xl font-semibold text-brass group-hover:underline">
                  {game.title}
                </h2>
                <p className="mt-1 text-sm text-parchment/80">{game.tagline}</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-parchment/65">
              <span>
                {game.minPlayers}–{game.maxPlayers} players
              </span>
              <span className="font-semibold text-brass">Play →</span>
            </div>
          </Link>
        ))}
        <JoinCodeForm showGamePicker />
      </section>

      <section aria-label="Play online elsewhere" className="flex w-full flex-col gap-4 text-left">
        <div>
          <h2 className="font-display text-2xl font-semibold text-brass">Play online elsewhere</h2>
          <p className="text-sm text-parchment/70">
            Free games on other sites. We just link you there.
          </p>
        </div>
        <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EXTERNAL_GAMES.map((g) => (
            <a
              key={g.title}
              href={g.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between gap-3 rounded-2xl border border-brass/35 bg-felt-900/80 p-5 transition-colors hover:border-brass hover:bg-felt-900"
            >
              <div>
                <h3 className="font-display text-xl font-semibold text-brass group-hover:underline">
                  {g.title}
                </h3>
                <p className="mt-1 text-xs text-parchment/65">{g.host}</p>
              </div>
              <span className="text-sm font-semibold text-brass">Open site ↗</span>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
