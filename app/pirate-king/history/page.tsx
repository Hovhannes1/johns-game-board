import type { Metadata } from 'next';
import { HistoryList } from '@/components/online/HistoryList';
import { strings } from '@/games/pirate-king/lib/strings';

export const metadata: Metadata = { title: `History — ${strings.appName}` };

export default function PirateKingHistoryPage() {
  return <HistoryList gameId="pirate-king" />;
}
