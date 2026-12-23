import type { Metadata } from 'next';
import { GameRulesPage } from '@/components/platform/GameRulesPage';
import { strings } from '@/games/bazar-blot/lib/strings';

export const metadata: Metadata = { title: `Rules — ${strings.appName}` };

export default function BazarBlotRulesPage() {
  return <GameRulesPage gameId="bazar-blot" />;
}
