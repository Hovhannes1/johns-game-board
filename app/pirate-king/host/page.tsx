import type { Metadata } from 'next';
import { CreateRoomForm } from '@/components/online/CreateRoomForm';
import { strings } from '@/games/pirate-king/lib/strings';

export const metadata: Metadata = { title: `Host — ${strings.appName}` };

export default function PirateKingHostPage() {
  return <CreateRoomForm gameId="pirate-king" />;
}
