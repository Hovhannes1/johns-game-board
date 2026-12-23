import type { Metadata } from 'next';
import Link from 'next/link';
import { strings } from '@/games/aramazd/lib/strings';

export const metadata: Metadata = { title: `Rules — ${strings.appName}` };

export default function AramazdRulesPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10">
      <header className="flex items-center gap-4">
        <h1 className="font-display text-4xl font-semibold text-brass">
          {strings.appName} — Rules
        </h1>
        <Link
          href="/aramazd/"
          className="ml-auto text-sm text-parchment/70 underline-offset-4 hover:underline"
        >
          Back
        </Link>
      </header>
      <section className="flex flex-col gap-3 text-sm leading-relaxed text-parchment/85">
        <p>
          <strong>Components &amp; Setup:</strong> 54 cards numbered <strong>1–9</strong> across{' '}
          <strong>6 colours</strong>. Each hand shuffles the deck and deals <strong>9 cards</strong>{' '}
          face down to each of the 2–6 players, setting any remaining cards aside. In a{' '}
          <strong>2-player game</strong>, two colours are removed (36-card deck) for a faster,
          tighter duel. Play proceeds clockwise; the starting player rotates clockwise each new
          hand.
        </p>
        <p>
          <strong>Starting a Round:</strong> The round leader plays <strong>1 card</strong> face up
          to the middle of the table. If all remaining cards in the leader&apos;s hand share the{' '}
          <strong>same number</strong> or the <strong>same colour</strong>, they may play{' '}
          <strong>all of them at once</strong> to end the hand immediately!
        </p>
        <p>
          <strong>On Your Turn:</strong> Either <strong>Play</strong> or <strong>Pass</strong>.
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Rule A — Card Count:</strong> Play either the <strong>same number</strong> of
            cards as the middle set, or <strong>one more card</strong> (e.g., against 2 cards you
            may play 2 or 3 cards).
          </li>
          <li>
            <strong>Rule B — Matching Set:</strong> Multiple cards played together must all share
            either the <strong>same number</strong> or the <strong>same colour</strong>.
          </li>
          <li>
            <strong>Rule C — Higher Value:</strong> Arrange your played cards&apos; digits from
            highest to lowest to form a number (e.g., 2, 4, and 9 = <strong>942</strong>). Your new
            set must beat the current middle value.
          </li>
          <li>
            <strong>Pick Up 1 Card:</strong> After playing (unless your hand is now empty!), you
            must take <strong>1 card</strong> from the previous middle set into your hand and
            discard the rest. You can never pick up a card you just played.
          </li>
          <li>
            <strong>Pass:</strong> Skip your turn for now — you may still play again later in the
            same round. When everyone except the last player who played passes consecutively, the
            middle is discarded and that player leads a fresh round.
          </li>
        </ul>
        <p>
          <strong>Ending a Hand &amp; Scoring:</strong> As soon as any player empties their hand
          (skipping pickup), the hand ends immediately. Every card left in your hand gives you{' '}
          <strong>+1 point</strong>.
        </p>
        <p>
          <strong>Game Length &amp; Winning:</strong> Configure the target in the lobby before
          starting: <strong>Super short</strong> (1 hand), <strong>Short</strong> (10 points),{' '}
          <strong>Standard</strong> (15 points), or <strong>Long</strong> (20 points). The game ends
          as soon as anyone reaches or exceeds the point limit, and the player with the{' '}
          <strong>fewest total points</strong> wins (ties share victory).
        </p>
      </section>
    </main>
  );
}
