import type { Metadata } from 'next';
import { GameRulesPage } from '@/components/platform/GameRulesPage';
import { strings } from '@/games/pirate-king/lib/strings';

export const metadata: Metadata = { title: `Rules — ${strings.appName}` };

export default function PirateKingRulesPage() {
  return <GameRulesPage gameId="pirate-king" />;
}
