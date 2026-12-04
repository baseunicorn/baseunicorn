import type { Availability } from "@/components/status";

/** The two ways to run BaseUnicorn today, in plain words for the public site. Desktop is deferred (D-V2-1). */
export type RunMode = {
  id: "cloud" | "selfhost";
  name: string;
  who: string;
  price: string;
  status: Availability;
  statusNote: string;
  facts: [string, string][];
};

export const RUN_MODES: RunMode[] = [
  {
    id: "cloud",
    name: "Cloud, in your browser",
    who: "For brands that want it running 24/7 without thinking about servers.",
    price: "Free to start · paid plans from ₹999 / $19 a month",
    status: "early",
    statusNote: "Free tools, leak check, store audit and brand kit work today. The workflows are in early access; paid plans open with billing.",
    facts: [
      ["Your data", "Our managed Postgres, backed up"],
      ["Workflows run", "On our servers, 24/7"],
      ["AI key", "Ours, included in your plan"],
      ["Connectors", "One-click connect, live updates"],
    ],
  },
  {
    id: "selfhost",
    name: "Self-host on your server",
    who: "For developers and teams who want to run it themselves.",
    price: "Free, MIT licence",
    status: "live",
    statusNote: "The code, web app and workflow engine are open on GitHub today.",
    facts: [
      ["Your data", "Your own Postgres"],
      ["Workflows run", "On your server"],
      ["AI key", "Your own"],
      ["Connectors", "Your own app keys and webhooks"],
    ],
  },
];
