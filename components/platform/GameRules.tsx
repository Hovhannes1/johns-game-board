'use client';

import { useState } from 'react';
import { getGameModule } from '@/platform/games/registry';
import { Button, Dialog } from '@/platform/ui/Dialog';
import { GameRulesSections } from './GameRulesPage';

const RULES_ICON = (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="size-5"
  >
    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
  </svg>
);

export function GameRulesDialog({
  gameId,
  open,
  onClose,
}: {
  gameId: string;
  open: boolean;
  onClose: () => void;
}) {
  const mod = getGameModule(gameId);
  return (
    <Dialog open={open} title="How to play" onClose={onClose} className="w-[min(42rem,94vw)]">
      {mod && (
        <p className="-mt-2 mb-4 text-xs tracking-[0.18em] text-parchment/60 uppercase">
          {mod.title} · {mod.minPlayers}–{mod.maxPlayers} players
        </p>
      )}
      <GameRulesSections sections={mod?.rules ?? []} />
      <div className="mt-5 flex justify-end">
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </div>
    </Dialog>
  );
}

/**
 * Floating bottom-left rules button mirroring `FloatingChat` in the bottom-right corner.
 * Lifts slightly on narrow portrait phones so it never blocks the leftmost hand card.
 */
export function FloatingRules({ gameId }: { gameId: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="fixed bottom-3 left-3 z-40 sm:bottom-4 sm:left-4 max-sm:portrait:bottom-20 max-sm:portrait:left-2.5">
        <button
          type="button"
          aria-label="Rules"
          title="How to play"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className={`flex size-11 cursor-pointer items-center justify-center rounded-full border shadow-lg transition-transform hover:scale-105 hover:bg-felt-900 ${
            open
              ? 'border-brass bg-felt-900 text-brass'
              : 'border-brass/50 bg-felt-900/95 text-brass'
          }`}
        >
          {RULES_ICON}
        </button>
      </div>
      <GameRulesDialog gameId={gameId} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
