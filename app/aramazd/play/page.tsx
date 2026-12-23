import type { Metadata } from 'next';
import { OnlineRoom } from '@/components/online/OnlineRoom';
import { strings } from '@/games/aramazd/lib/strings';

export const metadata: Metadata = { title: strings.appName };

export default function AramazdPlayPage() {
  return <OnlineRoom gameId="aramazd" />;
}
