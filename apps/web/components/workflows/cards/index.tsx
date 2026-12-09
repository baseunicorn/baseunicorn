/** Dashboard cards by id (WorkflowCard.tell.dashboardCard). `pnpm new:workflow` adds an import and an entry. */
import { BriefCard } from "./brief";
import { PnlCard } from "./pnl";
import type { CardProps } from "./types";
// new:workflow import (the scaffold adds lines above this one)

export const DASHBOARD_CARDS: Record<string, (p: CardProps) => Promise<React.ReactNode>> = {
  pnl: PnlCard,
  brief: BriefCard,
  // new:workflow card (the scaffold adds lines above this one)
};

export type { CardProps };
