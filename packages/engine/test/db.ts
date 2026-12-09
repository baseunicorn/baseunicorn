/** Test database guard: engine tests write and truncate tables, so they only run against a throwaway database. */
import { db } from "@baseunicorn/core/db";

export const TEST_DB = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
export const hasTestDb = Boolean(TEST_DB && /\/(ci|[^/?]*test[^/?]*)(\?|$)/.test(TEST_DB));
if (hasTestDb) process.env.DATABASE_URL = TEST_DB;

const TABLES = ["WebhookReceipt", "ConnectorActionExecution", "Job", "Approval", "Run", "TaskComment", "Task", "Trigger", "Event", "Agent", "UsageLedger", "Brand", "Membership", "Workspace", "User"];
export async function resetDb() {
  if (!hasTestDb) throw new Error("Refusing to reset a database whose name does not look like a test database");
  await db().$executeRawUnsafe(`TRUNCATE ${TABLES.map((t) => `"${t}"`).join(", ")} CASCADE`);
}
