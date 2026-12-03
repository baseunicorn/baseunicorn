import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const fail = (message: string, status = 400, extra?: Record<string, unknown>) => NextResponse.json({ error: message, ...extra }, { status });
export const zodFail = (e: ZodError) =>
  fail("Please check the form", 422, { issues: e.issues.map((i) => ({ path: i.path.join("."), message: i.message })) });
