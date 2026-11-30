'use client';

import type { ReactNode } from 'react';
import { useCallback, useState } from 'react';
import type { FloatingDockItem } from '@/platform/ui/FloatingDock';
import { useOnline } from '@/stores/online';

const CHAT_ICON = (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    className="size-5"
  >
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
  </svg>
);

/**
 * Builds the floating chat dock item and tracks unread messages arrived while
 * the chat popover is collapsed.
 */
export function useChatDockItem({
  side,
  isOpen,
  openLabel,
  closeLabel,
}: {
  side?: ReactNode;
  isOpen: boolean;
  openLabel: string;
  closeLabel: string;
}): { item: FloatingDockItem | null; markSeen: () => void } {
  const chat = useOnline((s) => s.chat);
  const [lastSeenId, setLastSeenId] = useState<string | null>(() => chat.at(-1)?.id ?? null);

  const markSeen = useCallback(() => {
    setLastSeenId(chat.at(-1)?.id ?? null);
  }, [chat]);

  if (!side) {
    return { item: null, markSeen };
  }

  let unread = 0;
  if (!isOpen && chat.length > 0) {
    if (lastSeenId === null) {
      unread = chat.length;
    } else {
      const idx = chat.findIndex((m) => m.id === lastSeenId);
      unread = idx === -1 ? chat.length : chat.length - 1 - idx;
    }
  }

  return {
    markSeen,
    item: {
      id: 'chat',
      label: openLabel,
      closeLabel,
      icon: CHAT_ICON,
      badge: unread,
      content: side,
    },
  };
}
