'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { BrowserRoomStore } from '@/platform/room/browser-store';
import type { RoomData } from '@/platform/room/host-room';
import type { RoomRecord } from '@/platform/room/store';

/** Top-right collapsible menu listing hosted rooms saved in IndexedDB: resume, delete, or clear all. */
export function RoomsMenu() {
  const storeRef = useRef<BrowserRoomStore | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [rooms, setRooms] = useState<RoomRecord[]>([]);
  const [open, setOpen] = useState(false);

  const refresh = () => {
    const store = storeRef.current;
    if (store) setRooms(store.allRooms().sort((a, b) => b.updatedAt - a.updatedAt));
  };

  useEffect(() => {
    const store = new BrowserRoomStore();
    storeRef.current = store;
    void store.open().then(refresh);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const remove = (id: string) => {
    storeRef.current?.deleteRoom(id);
    refresh();
  };

  const clearAll = () => {
    for (const r of rooms) storeRef.current?.deleteRoom(r.id);
    refresh();
  };

  if (rooms.length === 0) return null;

  return (
    <div ref={rootRef} className="absolute top-4 right-4 z-20 text-left">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="rooms-menu-panel"
        onClick={() => setOpen((o) => !o)}
        className="rounded-lg border border-brass/50 bg-felt-900/90 px-3 py-1.5 text-sm font-semibold text-brass hover:border-brass"
      >
        Rooms ({rooms.length}) {open ? '▴' : '▾'}
      </button>
      {open && (
        <section
          id="rooms-menu-panel"
          aria-label="Resume hosted rooms"
          className="absolute right-0 mt-2 flex w-[min(92vw,26rem)] flex-col gap-3 rounded-2xl border border-brass/35 bg-felt-900 p-4 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-brass">Resume hosted rooms</h2>
            <button
              type="button"
              onClick={clearAll}
              className="rounded-lg border border-[#f0a0a8]/50 px-2 py-1 text-xs font-semibold text-[#f0a0a8] hover:bg-[#f0a0a8]/10"
            >
              Clear all
            </button>
          </div>
          <ul className="flex max-h-[60vh] flex-col gap-2 overflow-y-auto">
            {rooms.map((r) => {
              const gameId = (r.data as RoomData | undefined)?.gameId ?? 'splendor';
              return (
                <li
                  key={r.id}
                  className="flex flex-wrap items-center gap-2 rounded-lg border border-parchment/15 bg-felt-950/60 px-3 py-2 text-sm"
                >
                  <span className="font-semibold">{r.name}</span>
                  <span className="rounded bg-parchment/10 px-2 py-0.5 text-xs uppercase tracking-wider text-parchment/75">
                    {gameId}
                  </span>
                  <span className="font-mono text-xs text-parchment/60">{r.code}</span>
                  <Link
                    href={`/${gameId}/play/#${r.code}`}
                    onClick={() => {
                      try {
                        window.sessionStorage?.setItem(`jgb:host:${r.code}`, '1');
                      } catch {
                        // Ignore.
                      }
                    }}
                    className="ml-auto rounded-lg bg-brass px-3 py-1 font-semibold text-felt-950 hover:bg-[#d9b45c]"
                  >
                    Resume
                  </Link>
                  <button
                    type="button"
                    aria-label={`Delete room ${r.name}`}
                    onClick={() => remove(r.id)}
                    className="rounded-lg border border-[#f0a0a8]/50 px-2 py-1 text-[#f0a0a8] hover:bg-[#f0a0a8]/10"
                  >
                    Delete
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
