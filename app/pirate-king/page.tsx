import type { Metadata } from 'next';
import Link from 'next/link';
import { ConnectionStatus } from '@/components/ConnectionStatus';
import { JoinCodeForm } from '@/components/online/JoinCodeForm';
import { strings } from '@/games/pirate-king/lib/strings';
import { online } from '@/games/splendor/lib/strings';

export const metadata: Metadata = { title: strings.appName };

const linkCard = 'block rounded-xl px-5 py-3 text-left transition-colors';

export default function PirateKingHomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col items-center justify-center gap-8 px-6 py-10 text-center">
      <div aria-hidden="true" className="flex gap-3 text-4xl leading-none">
        <span className="text-brass">👑</span>
        <span>☠</span>
        <span className="text-[#38bdf8]">⚓</span>
        <span className="text-[#f87171]">⚔</span>
      </div>
      <div>
        <h1 className="font-display text-5xl font-semibold tracking-wide text-brass sm:text-6xl">
          {strings.appName}
        </h1>
        <p className="mt-3 font-display text-xl opacity-90">{strings.tagline}</p>
      </div>
      <nav aria-label="Play Pirate King" className="flex w-full max-w-md flex-col gap-3">
        <JoinCodeForm gameId="pirate-king" />
        <Link
          href="/pirate-king/host/"
          className={`${linkCard} bg-brass text-felt-950 hover:bg-[#d9b45c]`}
        >
          <span className="block font-semibold">{online.home.host}</span>
          <span className="block text-sm opacity-80">{online.home.hostHint}</span>
        </Link>
        <div className="flex items-center justify-center gap-6 pt-1 text-sm text-parchment/70">
          <Link href="/pirate-king/rules/" className="underline-offset-4 hover:underline">
            {strings.home.rules}
          </Link>
          <Link href="/pirate-king/history/" className="underline-offset-4 hover:underline">
            {online.home.history}
          </Link>
          <Link href="/" className="underline-offset-4 hover:underline">
            {strings.home.backToAll}
          </Link>
        </div>
      </nav>
      <ConnectionStatus />
    </main>
  );
}
