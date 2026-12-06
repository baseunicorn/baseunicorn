/** Department colours used across the site (design/design-system.md). Small marks only, never large fills. */
export const TEAM = {
  inventory: { name: "Inventory", color: "var(--color-t-inventory)" },
  support: { name: "Support", color: "var(--color-t-support)" },
  fulfilment: { name: "Fulfilment", color: "var(--color-t-fulfilment)" },
  finance: { name: "Finance", color: "var(--color-t-finance)" },
  growth: { name: "Growth", color: "var(--color-t-growth)" },
  commerce: { name: "Commerce", color: "var(--color-t-commerce)" },
} as const;
export type TeamId = keyof typeof TEAM;

export function TeamDot({ team, className = "" }: { team: TeamId; className?: string }) {
  return <span aria-hidden className={`inline-block size-2 shrink-0 rounded-full ${className}`} style={{ background: TEAM[team].color }} />;
}
