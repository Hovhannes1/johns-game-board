import type { Metadata } from 'next';
import { OnlineRoom } from '@/components/online/OnlineRoom';
import { strings } from '@/games/pirate-king/lib/strings';

export const metadata: Metadata = { title: strings.appName };

export default function PirateKingPlayPage() {
  return <OnlineRoom gameId="pirate-king" />;
}
