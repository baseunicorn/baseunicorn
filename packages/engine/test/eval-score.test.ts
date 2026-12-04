import { describe, expect, it } from "vitest";
import { labelLine, numbersIn, skuLine, statesAmount, toolCalls, within } from "../evals/score";
import type { Message } from "../src/model";

describe("golden eval scoring", () => {
  it("reads Indian and Western grouped numbers", () => {
    expect(numbersIn("Revenue ₹1,23,456.50, CM2 -4,210, 38 orders")).toEqual([123456.5, -4210, 38]);
  });

  it("accepts an amount stated exactly or rounded to the rupee, not a different one", () => {
    expect(statesAmount("Net revenue ₹1,23,456.50", 12_345_650)).toBe(true);
    expect(statesAmount("Net revenue ₹1,23,457", 12_345_650)).toBe(true);
    expect(statesAmount("CM2 was -₹4,210", -421_000)).toBe(true);
    expect(statesAmount("Net revenue ₹1.23 L", 12_345_650)).toBe(false);
  });

  it("parses verdict lines and SKU lines", () => {
    const text = "Label A: PASS — none\nLabel B: BLOCKED — IN-FSSAI-LBL-005\nSKU 2: landed 314.15, D2C CM2 ₹-12.4 (loss)";
    expect(labelLine(text, "B")).toMatchObject({ verdict: "BLOCKED" });
    expect(labelLine(text, "C").verdict).toBeNull();
    expect(skuLine(text, "2")).toEqual({ landed: 314.15, cm2: -12.4, verdict: "loss" });
    expect(within(312, 314.15)).toBe(true);
    expect(within(300, 314.15)).toBe(false);
  });

  it("pairs tool calls with their results", () => {
    const messages: Message[] = [
      { role: "assistant", content: [{ type: "tool_use", id: "t1", name: "get_kpis", input: {} }] },
      { role: "user", content: [{ type: "tool_result", tool_use_id: "t1", content: "{\"revenue\":1}" }] },
    ];
    expect(toolCalls(messages)).toEqual([{ id: "t1", name: "get_kpis", input: {}, result: "{\"revenue\":1}", isError: false }]);
  });
});
