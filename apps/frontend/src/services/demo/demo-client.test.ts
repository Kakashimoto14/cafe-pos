import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OrderPayload } from "@cafe/shared-types";
import { businessDateKey } from "@/lib/business-time";
import { setDemoRole, withDemoClient } from "@/lib/demo-mode";
import { demoApiClient, demoSidebarDataClient } from "@/services/demo/demo-client";
import { createDemoState } from "@/services/demo/demo-seed";
import { resetDemoState } from "@/services/demo/demo-store";

const latte = (quantity = 1, extra: Partial<OrderPayload> = {}): OrderPayload => ({
  order_type: "dine_in",
  payment_method: "cash",
  amount_paid: 100_000,
  items: [{ product_id: "COF-LAT-003", quantity }],
  ...extra
});

const onHand = async (id: string) => (await demoApiClient.ingredients()).find((ingredient) => ingredient.id === id)?.quantityOnHand;

beforeEach(() => {
  setDemoRole("manager");
  resetDemoState();
});

describe("demo orders", () => {
  it("deducts recipe and add-on ingredients and returns the right total", async () => {
    const [beans, milk] = [await onHand("ING-COFFEE-BEANS"), await onHand("ING-FRESH-MILK")];
    const before = await demoSidebarDataClient.getDashboardSummary();

    const result = await demoApiClient.createOrder({
      ...latte(),
      discount_id: "WELCOME10",
      amount_paid: 1000,
      items: [{ product_id: "COF-LAT-003", quantity: 2, addons: [{ addon_id: "ADD-ESP-SHOT", quantity: 1 }] }]
    });

    // (165 + 25) * 2 = 380, less 10% = 342, plus 12% VAT = 383.04
    expect(result.grandTotal).toBe(383.04);
    expect(await onHand("ING-COFFEE-BEANS")).toBe(beans! - 72);
    expect(await onHand("ING-FRESH-MILK")).toBe(milk! - 360);

    const order = await demoApiClient.getOrderById(result.id);
    expect(order.changeDue).toBe(616.96);
    expect((await demoSidebarDataClient.getDashboardSummary()).ordersToday).toBe(before.ordersToday + 1);
  });

  it("changes nothing when an ingredient runs short", async () => {
    const beans = await onHand("ING-COFFEE-BEANS");

    await expect(
      demoApiClient.createOrder(latte(1, { items: [{ product_id: "COF-LAT-003", quantity: 1 }, { product_id: "PAS-MUF-010", quantity: 9 }] }))
    ).rejects.toThrow("Insufficient ingredient stock for Muffin Batter.");

    expect(await onHand("ING-COFFEE-BEANS")).toBe(beans);
  });

  it("applies the payment and discount rules of the live store", async () => {
    await expect(demoApiClient.createOrder(latte(1, { amount_paid: 100 }))).rejects.toThrow("Cash tendered");
    await expect(demoApiClient.createOrder(latte(1, { payment_method: "gcash" }))).rejects.toThrow("payment reference");

    setDemoRole("cashier");
    await expect(demoApiClient.createOrder(latte(1, { discount_id: "COURTESY10" }))).rejects.toThrow("not allowed");
  });
});

describe("demo seed", () => {
  it("covers 30 business days, never in the future, even just after midnight", () => {
    const now = new Date("2026-03-01T00:05:00+08:00");
    const { orders } = createDemoState(now);

    expect(new Set(orders.map((order) => order.queueDate)).size).toBe(30);
    expect(orders.every((order) => new Date(order.createdAt) <= now)).toBe(true);
    expect(orders.every((order) => businessDateKey(new Date(order.createdAt)) === order.queueDate)).toBe(true);
  });
});

describe("withDemoClient", () => {
  it("never reaches the live client in demo mode", async () => {
    const live = { save: vi.fn(async () => "live") };
    const client = withDemoClient(live, async () => ({ save: vi.fn(async () => "demo") }));

    expect(await client.save()).toBe("demo");
    expect(live.save).not.toHaveBeenCalled();

    setDemoRole(null);
    expect(await client.save()).toBe("live");
  });

  it("covers every method of the live clients", async () => {
    const { apiClient } = await import("@/services/api-client");
    const { sidebarDataClient } = await import("@/services/sidebar-data");

    expect(Object.keys(demoApiClient).sort()).toEqual(Object.keys(apiClient).sort());
    expect(Object.keys(demoSidebarDataClient).sort()).toEqual(Object.keys(sidebarDataClient).sort());
  });
});
