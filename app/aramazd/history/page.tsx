import type { Metadata } from 'next';
import { HistoryList } from '@/components/online/HistoryList';
import { strings } from '@/games/aramazd/lib/strings';

export const metadata: Metadata = { title: `History — ${strings.appName}` };

export default function AramazdHistoryPage() {
  return <HistoryList gameId="aramazd" />;
}
