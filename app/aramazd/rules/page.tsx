import type { Metadata } from 'next';
import { GameRulesPage } from '@/components/platform/GameRulesPage';
import { strings } from '@/games/aramazd/lib/strings';

export const metadata: Metadata = { title: `Rules — ${strings.appName}` };

export default function AramazdRulesPage() {
  return <GameRulesPage gameId="aramazd" />;
}
