'use client';

import type { ReactNode } from 'react';
import { useState } from 'react';
import { FloatingDock } from '@/platform/ui/FloatingDock';
import { useChatDockItem } from './useChatDockItem';

/**
 * Floating bottom-right collapsible chat widget with unread message badge.
 * Shared across all game tables.
 */
export function FloatingChat({
  side,
  openLabel,
  closeLabel,
}: {
  side?: ReactNode;
  openLabel: string;
  closeLabel: string;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const { item, markSeen } = useChatDockItem({
    side,
    isOpen: openId === 'chat',
    openLabel,
    closeLabel,
  });

  const handleOpenChange = (nextId: string | null) => {
    if (openId === 'chat' || nextId === 'chat') {
      markSeen();
    }
    setOpenId(nextId);
  };

  return (
    <FloatingDock items={item ? [item] : []} openId={openId} onOpenChange={handleOpenChange} />
  );
}
