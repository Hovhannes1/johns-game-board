import type { Metadata } from 'next';
import { CreateRoomForm } from '@/components/online/CreateRoomForm';
import { strings } from '@/games/aramazd/lib/strings';

export const metadata: Metadata = { title: `Host — ${strings.appName}` };

export default function AramazdHostPage() {
  return <CreateRoomForm gameId="aramazd" />;
}
