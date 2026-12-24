import type { OrderListItem, SalesSummary } from "@cafe/shared-types";
import { businessDateKey, formatBusinessDay } from "@/lib/business-time";

/** Rolls completed orders up into the figures shown on the sales report. */
export function summarizeOrders(orders: OrderListItem[], productCategories: ReadonlyMap<string, string>): SalesSummary {
  const ordersCount = orders.length;
  const revenueTotal = orders.reduce((sum, order) => sum + order.grandTotal, 0);
  const topItems = new Map<string, SalesSummary["topItems"][number]>();
  const payments = new Map<string, SalesSummary["paymentBreakdown"][number]>();
  const categories = new Map<string, SalesSummary["categoryBreakdown"][number]>();
  const days = new Map<string, SalesSummary["salesByDay"][number]>();

  for (const order of orders) {
    const date = businessDateKey(new Date(order.createdAt));
    const day = days.get(date) ?? { date, label: formatBusinessDay(date), revenue: 0, orders: 0 };
    day.revenue += order.grandTotal;
    day.orders += 1;
    days.set(date, day);

    const payment = payments.get(order.paymentMethod) ?? { method: order.paymentMethod, orders: 0, revenue: 0 };
    payment.orders += 1;
    payment.revenue += order.grandTotal;
    payments.set(order.paymentMethod, payment);

    for (const item of order.items) {
      const top = topItems.get(item.productName) ?? { productName: item.productName, quantity: 0, revenue: 0 };
      top.quantity += item.quantity;
      top.revenue += item.lineTotal;
      topItems.set(item.productName, top);

      const name = productCategories.get(item.productId) ?? item.category ?? "Uncategorized";
      const category = categories.get(name) ?? { category: name, quantity: 0, revenue: 0 };
      category.quantity += item.quantity;
      category.revenue += item.lineTotal;
      categories.set(name, category);
    }
  }

  return {
    revenueTotal,
    ordersCount,
    averageOrderValue: ordersCount === 0 ? 0 : Number((revenueTotal / ordersCount).toFixed(2)),
    topItems: [...topItems.values()].sort((left, right) => right.quantity - left.quantity).slice(0, 5),
    salesByDay: [...days.values()].sort((left, right) => left.date.localeCompare(right.date)),
    paymentBreakdown: [...payments.values()].sort((left, right) => right.revenue - left.revenue),
    categoryBreakdown: [...categories.values()].sort((left, right) => right.revenue - left.revenue),
    orders,
    recentOrders: orders.slice(0, 8)
  };
}
