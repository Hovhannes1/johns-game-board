import Link from 'next/link';
import { getGameModule } from '@/platform/games/registry';
import type { GameRulesSection } from '@/platform/games/types';

export function GameRulesSections({ sections }: { sections: readonly GameRulesSection[] }) {
  return (
    <div className="flex flex-col gap-4 text-sm leading-relaxed text-parchment/85">
      {sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-1.5">
          <h3 className="font-display text-lg font-semibold text-brass">{section.heading}</h3>
          {section.body && <p>{section.body}</p>}
          {section.items && section.items.length > 0 && (
            <ul className="list-disc space-y-1.5 pl-5">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

/** Shared static `/<gameId>/rules/` page driven by `GameModule.rules`. */
export function GameRulesPage({ gameId }: { gameId: string }) {
  const mod = getGameModule(gameId);
  if (!mod) throw new Error(`Unknown game module: ${gameId}`);

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-10">
      <header className="flex items-center gap-4">
        <h1 className="font-display text-4xl font-semibold text-brass">{mod.title} — Rules</h1>
        <Link
          href={`/${gameId}/`}
          className="ml-auto text-sm text-parchment/70 underline-offset-4 hover:underline"
        >
          Back
        </Link>
      </header>
      <GameRulesSections sections={mod.rules} />
    </main>
  );
}
