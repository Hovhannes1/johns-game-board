'use client';

import type { ReactNode } from 'react';

export interface FloatingDockItem {
  id: string;
  label: string;
  closeLabel: string;
  icon: ReactNode;
  badge?: number;
  content: ReactNode;
}

interface FloatingDockProps {
  items: readonly FloatingDockItem[];
  openId: string | null;
  onOpenChange: (id: string | null) => void;
}

/**
 * Floating bottom-right dock of collapsible popovers (chat, game log, etc.).
 * Reclaimed from the main table grid so the board gets full width.
 */
export function FloatingDock({ items, openId, onOpenChange }: FloatingDockProps) {
  if (items.length === 0) return null;

  const active = openId ? (items.find((item) => item.id === openId) ?? null) : null;

  return (
    <div className="fixed right-3 bottom-3 z-40 flex flex-col items-end gap-2 sm:right-4 sm:bottom-4">
      {active && (
        <div className="w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-brass/35 bg-felt-950/95 p-3 shadow-2xl backdrop-blur-sm">
          <div className="mb-1 flex justify-end">
            <button
              type="button"
              aria-label={active.closeLabel}
              onClick={() => onOpenChange(null)}
              className="rounded-md px-2 py-0.5 text-xs text-parchment/70 hover:bg-white/10 hover:text-parchment"
            >
              ✕
            </button>
          </div>
          {active.content}
        </div>
      )}

      <div className="flex items-center gap-2">
        {items.map((item) => {
          const isOpen = active?.id === item.id;
          const badge = item.badge ?? 0;
          return (
            <button
              key={item.id}
              type="button"
              aria-label={isOpen ? item.closeLabel : item.label}
              aria-expanded={isOpen}
              onClick={() => onOpenChange(isOpen ? null : item.id)}
              className={`relative flex size-11 items-center justify-center rounded-full border shadow-lg transition-transform hover:scale-105 hover:bg-felt-900 ${
                isOpen
                  ? 'border-brass bg-felt-900 text-brass'
                  : 'border-brass/50 bg-felt-900/95 text-brass'
              }`}
            >
              {item.icon}
              {badge > 0 && (
                <span
                  aria-label={`${badge} unread`}
                  className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gem-ruby px-1 text-[11px] leading-none font-bold text-white ring-2 ring-felt-950"
                >
                  {badge > 99 ? '99+' : badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
