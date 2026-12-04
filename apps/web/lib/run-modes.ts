import type { Availability } from "@/components/status";

/** The three ways to run BaseUnicorn (ARCHITECTURE §10.1), in plain words for the public site. */
export type RunMode = {
  id: "cloud" | "desktop" | "selfhost";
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
    price: "Free to start · plans from ₹999 / $19 a month",
    status: "early",
    statusNote: "Free tools, store audit, brand kit and sign-in work today. Agents running your store are in early access.",
    facts: [
      ["Your data", "Our managed Postgres, backed up"],
      ["Agents run", "On our servers, 24/7"],
      ["AI key", "Ours, included in your plan"],
      ["Connectors", "One-click connect, live updates"],
    ],
  },
  {
    id: "desktop",
    name: "Desktop app, Mac and Windows",
    who: "For founders who want everything on their own laptop, free. Local mode keeps your data on the laptop; Cloud mode is the same app signed in to your Cloud account.",
    price: "Free (Local mode) · Cloud mode uses your plan",
    status: "soon",
    statusNote: "Not released yet. Join early access for the first build.",
    facts: [
      ["Your data", "On your laptop (Local mode)"],
      ["Agents run", "While your laptop is awake"],
      ["AI key", "Your own, kept in your computer's keychain"],
      ["Connectors", "Connect once, checks for updates every 10 minutes"],
    ],
  },
  {
    id: "selfhost",
    name: "Self-host on your server",
    who: "For developers and teams who want to run it themselves.",
    price: "Free, MIT licence",
    status: "live",
    statusNote: "The code, web app and agent engine are open on GitHub today.",
    facts: [
      ["Your data", "Your own Postgres"],
      ["Agents run", "On your server"],
      ["AI key", "Your own"],
      ["Connectors", "Your own app keys and webhooks"],
    ],
  },
];
