import { describe, expect, it } from "vitest";
import type { OrderListItem } from "@cafe/shared-types";
import { addDays, businessDateKey, businessDateTimeToIso } from "@/lib/business-time";
import { suggestTender } from "@/lib/money";
import { summarizeOrders } from "@/lib/sales-summary";

describe("business time", () => {
  it("keeps early-morning Manila orders on their own day", () => {
    // 7:30 AM on March 2 in Manila is still March 1 in UTC.
    const createdAt = "2026-03-01T23:30:00.000Z";
    const order = { createdAt, grandTotal: 100, paymentMethod: "cash", items: [] } as unknown as OrderListItem;

    expect(businessDateKey(new Date(createdAt))).toBe("2026-03-02");
    expect(summarizeOrders([order], new Map()).salesByDay[0]).toMatchObject({ date: "2026-03-02", label: "Mar 2" });
  });

  it("reads report filters as Manila days", () => {
    expect(businessDateTimeToIso("2026-03-02")).toBe("2026-03-01T16:00:00.000Z");
    expect(businessDateTimeToIso("2026-03-02T23:59:59")).toBe("2026-03-02T15:59:59.000Z");
    expect(businessDateTimeToIso("2026-03-02T00:00:00.000Z")).toBe("2026-03-02T00:00:00.000Z");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("suggestTender", () => {
  it("offers amounts above the total without repeats", () => {
    expect(suggestTender(336)).toEqual([350, 400, 500, 1000]);
    expect(suggestTender(500)).toEqual([1000]);
  });
});
