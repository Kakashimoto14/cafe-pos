import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { RevenueColumns } from "@/components/charts/RevenueColumns";
import { Card } from "@/components/ui/card";
import { PageErrorState, SectionCardSkeleton, StatCardsSkeleton } from "@/components/ui/page-states";
import { Skeleton } from "@/components/ui/skeleton";
import { useCafeSettings } from "@/hooks/use-cafe-settings";
import { appQueryOptions, getDefaultSalesDateRange, toInclusiveDateTime } from "@/lib/app-queries";
import { BUSINESS_TIME_ZONE } from "@/lib/business-time";
import { formatMoney } from "@/lib/money";
import { useAuthStore } from "@/stores/auth-store";
import { canManageInventory, canViewSales } from "@/utils/roles";

function RevenueCard({ currency }: { currency?: string }) {
  const range = useMemo(() => getDefaultSalesDateRange(new Date(), 13), []);
  const salesQuery = useQuery(appQueryOptions.salesSummary({ from: range.from, to: toInclusiveDateTime(range.to) }));

  return (
    <Card className="p-5">
      <div className="mb-6 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold">Revenue, last 14 days</h2>
        <Link to="/sales" className="text-sm font-semibold text-crema hover:underline">
          Sales report
        </Link>
      </div>
      {salesQuery.data ? (
        <RevenueColumns salesByDay={salesQuery.data.salesByDay} from={range.from} to={range.to} currency={currency} />
      ) : salesQuery.isError ? (
        <p className="text-sm text-danger">{salesQuery.error.message}</p>
      ) : (
        <Skeleton className="h-56 w-full" />
      )}
    </Card>
  );
}

export function DashboardPage() {
  const role = useAuthStore((state) => state.user?.role);
  const currency = useCafeSettings().data?.currency;
  const summaryQuery = useQuery(appQueryOptions.dashboard());

  if (summaryQuery.isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-3xl">Today</h1>
        <StatCardsSkeleton />
        <SectionCardSkeleton rows={3} />
      </div>
    );
  }

  if (summaryQuery.isError) {
    return <PageErrorState title="Today's figures did not load" message={summaryQuery.error.message} onRetry={() => void summaryQuery.refetch()} />;
  }

  const summary = summaryQuery.data;

  if (!summary) {
    return null;
  }

  const lowStock = [
    ...(summary.lowStockIngredients ?? []).map((item) => ({ id: item.id, name: item.name, left: `${item.quantityOnHand} ${item.unit}`, alert: item.lowStockThreshold })),
    ...summary.lowStockItems.map((item) => ({ id: item.id, name: item.name, left: `${item.stockQuantity} pcs`, alert: item.lowStockThreshold }))
  ];
  const metrics = [
    { label: "Orders", value: `${summary.ordersToday}` },
    { label: "Average order", value: formatMoney(summary.ordersToday ? summary.revenueToday / summary.ordersToday : 0, currency) },
    { label: "Items on the menu", value: `${summary.activeProducts}` },
    { label: "Low on stock", value: `${lowStock.length}` }
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl">Today</h1>

      <section aria-label="Today's figures" className="flex flex-col gap-6 border-y border-line py-6 xl:flex-row xl:items-end xl:gap-14">
        <div>
          <div className="text-sm text-ink-soft">Revenue</div>
          <div className="mt-1 font-display text-5xl leading-none text-crema md:text-6xl">{formatMoney(summary.revenueToday, currency)}</div>
        </div>
        <dl className="grid grid-cols-2 gap-x-10 gap-y-5 sm:flex sm:flex-wrap">
          {metrics.map((metric) => (
            <div key={metric.label}>
              <dt className="text-sm text-ink-soft">{metric.label}</dt>
              <dd className="mt-1 text-2xl font-semibold">{metric.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          {canViewSales(role) ? <RevenueCard currency={currency} /> : null}
          <Card className="p-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-lg font-semibold">Latest orders</h2>
              <Link to="/orders" className="text-sm font-semibold text-crema hover:underline">
                All orders
              </Link>
            </div>
            {summary.recentOrders.length === 0 ? (
              <p className="mt-4 text-ink-soft">No orders yet. The first one rung up on the till shows here.</p>
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {summary.recentOrders.map((order) => (
                  <li key={order.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="truncate font-mono text-[15px]">{order.orderNumber}</div>
                      <div className="text-sm text-ink-soft">
                        {order.cashierName}, <span className="uppercase">{order.paymentMethod}</span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-semibold">{formatMoney(order.grandTotal, currency)}</div>
                      <div className="text-sm text-ink-soft">
                        {new Date(order.createdAt).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", timeZone: BUSINESS_TIME_ZONE })}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card className="p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-lg font-semibold">Restock soon</h2>
            {canManageInventory(role) ? (
              <Link to="/inventory" className="text-sm font-semibold text-crema hover:underline">
                Inventory
              </Link>
            ) : null}
          </div>
          {lowStock.length === 0 ? (
            <p className="mt-4 text-ink-soft">Everything is above its alert level.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line">
              {lowStock.map((item) => (
                <li key={item.id} className="flex items-baseline justify-between gap-3 py-3">
                  <span className="font-medium">{item.name}</span>
                  <span className="text-right text-sm">
                    <span className="font-semibold text-danger">{item.left} left</span>
                    <span className="block text-ink-soft">alert at {item.alert}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
