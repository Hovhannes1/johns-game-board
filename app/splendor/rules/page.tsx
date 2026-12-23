import type { Metadata } from 'next';
import { GameRulesPage } from '@/components/platform/GameRulesPage';
import { strings } from '@/games/splendor/lib/strings';

export const metadata: Metadata = { title: `Rules — ${strings.appName}` };

export default function SplendorRulesPage() {
  return <GameRulesPage gameId="splendor" />;
}
