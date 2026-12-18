import type { Metadata } from 'next';
import Link from 'next/link';
import { strings } from '@/games/pirate-king/lib/strings';

export const metadata: Metadata = { title: `Rules — ${strings.appName}` };

export default function PirateKingRulesPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10">
      <header className="flex items-center gap-4">
        <h1 className="font-display text-4xl font-semibold text-brass">
          {strings.appName} — Rules
        </h1>
        <Link
          href="/pirate-king/"
          className="ml-auto text-sm text-parchment/70 underline-offset-4 hover:underline"
        >
          Back
        </Link>
      </header>
      <section className="flex flex-col gap-3 text-sm leading-relaxed text-parchment/85">
        <p>
          <strong>Objective:</strong> The contest lasts <strong>10 hands</strong> for 2–6 players.
          Hand 1 deals 1 card each, Hand 2 deals 2 cards each, up to 10 cards in Hand 10. Before
          each hand, everyone simultaneously bids (&ldquo;YO – HO – HO!&rdquo;) the exact number of
          tricks they intend to win. Highest score after 10 hands wins.
        </p>
        <p>
          <strong>66-Card Deck:</strong> 52 colour cards (Yellow, Blue, Red, and Black Flag trump,
          each numbered 1–13), 5 Escape cards, 5 Pirate cards, 2 Mermaid cards, 1 Scary Mary card,
          and 1 Pirate King card.
        </p>
        <p>
          <strong>Following Suit:</strong> The player to the dealer&apos;s left leads Trick 1; each
          subsequent trick is led by the previous winner. You must follow the led suit if able,
          except <strong>special cards may be played at any time</strong>. If a special card leads,
          the next numbered suit card played sets the led suit for the rest of the trick. Black Flag
          is the trump suit and beats Yellow, Blue, and Red, but may only be played off-suit when
          you hold none of the led colour.
        </p>
        <p>
          <strong>Special Cards:</strong>
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Escape (0):</strong> Always loses, unless every card in the trick is an Escape
            (first Escape wins).
          </li>
          <li>
            <strong>Mermaid:</strong> Beats all numbered suits (including Black Flag) and beguiles
            the <strong>Pirate King</strong>! Beaten by Pirates unless the Pirate King is also in
            the trick, in which case the first Mermaid always wins.
          </li>
          <li>
            <strong>Pirate:</strong> Beats all numbered suits and Mermaids. First Pirate played wins
            ties.
          </li>
          <li>
            <strong>Scary Mary:</strong> Choose whether to play her as a <em>Pirate</em> or an{' '}
            <em>Escape</em> when playing the card.
          </li>
          <li>
            <strong>Pirate King:</strong> Beats every card except a Mermaid.
          </li>
        </ul>
        <p>
          <strong>Scoring &amp; Zero Bids:</strong> Hit an exact non-zero bid for{' '}
          <strong>+20 points per trick won</strong>; miss it and lose{' '}
          <strong>-10 points per trick off</strong> (and forfeit all bonuses). Bid{' '}
          <strong>0 tricks</strong> and succeed for <strong>+10 × hand number</strong>; take even
          one trick on a 0 bid and lose <strong>-10 × hand number</strong>.
        </p>
        <p>
          <strong>Gold-Coin Bonuses (only awarded when you hit your exact bid):</strong> Winning a
          trick with the <strong>Pirate King</strong> awards <strong>+30 points</strong> per Pirate
          in that trick (Scary Mary always counts as a Pirate, even if played as Escape). Catching
          the <strong>Pirate King</strong> with a <strong>Mermaid</strong> awards{' '}
          <strong>+50 points</strong>.
        </p>
      </section>
    </main>
  );
}
