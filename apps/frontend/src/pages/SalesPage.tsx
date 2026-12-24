import { formatBusinessDateTime } from "@/lib/business-time";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Download, LineChart, Printer, ReceiptText, Search, TrendingUp, Wallet, X } from "lucide-react";
import { BrandLogo } from "@/components/branding/BrandLogo";
import { RevenueColumns } from "@/components/charts/RevenueColumns";
import { Card } from "@/components/ui/card";
import { PaginationControls, PageErrorState, StatCardsSkeleton, TableSkeleton } from "@/components/ui/page-states";
import { useCafeSettings } from "@/hooks/use-cafe-settings";
import { appQueryOptions, DEFAULT_SALES_PAGE_SIZE, getDefaultSalesDateRange, toInclusiveDateTime } from "@/lib/app-queries";
import { getBrandLogoUrl } from "@/lib/cafe-settings";
import { downloadSalesReportCsv, formatReportMoney } from "@/lib/reporting";

export function SalesPage() {
  const defaultDateRange = useMemo(() => getDefaultSalesDateRange(), []);
  const [from, setFrom] = useState(defaultDateRange.from);
  const [to, setTo] = useState(defaultDateRange.to);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const settingsQuery = useCafeSettings();
  const limit = DEFAULT_SALES_PAGE_SIZE;

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => window.clearTimeout(timeoutId);
  }, [query]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, from, to]);

  const rangeEnd = toInclusiveDateTime(to);
  const salesQuery = useQuery(appQueryOptions.salesSummary({ from, to: rangeEnd }));
  const salesOrdersQuery = useQuery(
    appQueryOptions.salesOrders({
      page,
      limit,
      search: debouncedQuery || undefined,
      from,
      to: rangeEnd
    })
  );

  const currency = settingsQuery.data?.currency ?? "PHP";
  const summary = salesQuery.data;
  const generatedAt = useMemo(() => new Date(), [from, to, summary?.ordersCount, summary?.revenueTotal]);

  if (salesQuery.isLoading) {
    return (
      <div className="space-y-6">
        <section className="rounded-xl border border-line bg-panel p-6">
          <div className="h-4 w-24 rounded-xl bg-tint" />
          <div className="mt-4 h-10 w-56 rounded-xl bg-tint" />
        </section>
        <StatCardsSkeleton />
        <TableSkeleton rows={6} columns={6} />
      </div>
    );
  }

  if (salesQuery.isError) {
    return <PageErrorState title="Sales unavailable" message={salesQuery.error.message} onRetry={() => void salesQuery.refetch()} />;
  }

  if (!summary) {
    return (
      <PageErrorState
        title="Sales summary unavailable"
        message="The sales summary did not return any data for this request."
        onRetry={() => void salesQuery.refetch()}
      />
    );
  }

  const salesByDay = summary.salesByDay;
  const topItems = summary.topItems;
  const paymentBreakdown = summary.paymentBreakdown;
  const categoryBreakdown = summary.categoryBreakdown;
  const ordersCount = summary.ordersCount;
  const hasActiveSearch = debouncedQuery.length > 0;
  const transactionRows = salesOrdersQuery.data?.data ?? [];
  const bestSeller = summary.topItems[0];
  const maxTopItemRevenue = Math.max(...topItems.map((item) => item.revenue), 0);
  const maxCategoryRevenue = Math.max(...categoryBreakdown.map((item) => item.revenue), 0);
  const salesListMessage = salesOrdersQuery.isError
    ? salesOrdersQuery.error.message
    : hasActiveSearch
      ? "No matching sales transaction found."
      : "No completed sales yet.";
  const cards = [
    { label: "Total sales", value: formatReportMoney(summary.revenueTotal, currency), icon: Wallet },
    { label: "Total orders", value: `${ordersCount}`, icon: ReceiptText },
    { label: "Average order", value: formatReportMoney(summary.averageOrderValue, currency), icon: TrendingUp },
    { label: "Best seller", value: bestSeller?.productName ?? "No sales yet", icon: BarChart3 }
  ];

  return (
    <div className="space-y-6 print:space-y-4">
      <section>
        <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
          <div className="flex items-start gap-4">
            <BrandLogo src={getBrandLogoUrl(settingsQuery.data)} alt={`${settingsQuery.data?.storeName ?? "Cafe"} logo`} className="hidden h-16 print:block" />
            <div>
              <h1 className="font-display text-3xl text-ink">Sales Report</h1>
              <p className="mt-1 text-sm text-ink-soft">{settingsQuery.data?.storeName ?? "Cafe"}, as of {formatBusinessDateTime(generatedAt)}</p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] print:hidden">
            <label className="space-y-2">
              <span className="text-sm font-medium text-ink-soft">From</span>
              <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className="h-11 w-full rounded-2xl px-3" />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-medium text-ink-soft">To</span>
              <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className="h-11 w-full rounded-2xl px-3" />
            </label>
            <button
              type="button"
              onClick={() => downloadSalesReportCsv({ settings: settingsQuery.data ?? undefined, summary, from, to })}
              className="inline-flex h-12 items-center justify-center rounded-2xl border border-line bg-panel px-4 text-sm font-semibold text-ink-soft transition hover:bg-tint"
            >
              <Download className="mr-2 h-4 w-4" />
              Download report
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-12 items-center justify-center rounded-2xl border border-crema bg-crema px-4 text-sm font-semibold text-crema-ink transition hover:bg-crema/85"
            >
              <Printer className="mr-2 h-4 w-4" />
              Print report
            </button>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">
        {cards.map((card) => (
          <Card key={card.label} className="p-4 md:p-5">
            <div className="flex items-center justify-between">
              <div className="text-sm text-ink-soft">{card.label}</div>
              <card.icon className="h-4 w-4 text-ink-mute" />
            </div>
            <div className="mt-3 break-words text-xl font-semibold md:text-3xl text-ink">{card.value}</div>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <Card className="border-line bg-panel p-5">
          <div className="flex items-center gap-3">
            <div>
              <h2 className="text-xl font-semibold text-ink">Daily revenue trend</h2>
            </div>
          </div>
          {salesByDay.length === 0 ? (
            <p className="mt-5 text-sm text-ink-soft">No completed sales in these dates.</p>
          ) : (
            <RevenueColumns salesByDay={salesByDay} from={from} to={to} currency={currency} className="mt-8" />
          )}
        </Card>

        <Card className="border-line bg-panel p-5">
          <div className="flex items-center gap-3">
            <div>
              <h2 className="text-xl font-semibold text-ink">Best-selling items</h2>
            </div>
          </div>
          <div className="mt-5 space-y-4">
            {topItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line-strong bg-well p-6 text-sm text-ink-soft">
                Top products will appear after the first completed sale in this date range.
              </div>
            ) : (
              topItems.map((item) => (
                <div key={item.productName}>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-ink">{item.productName}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-ink">{item.quantity} sold</div>
                      <div className="text-sm text-ink-soft">{formatReportMoney(item.revenue, currency)}</div>
                    </div>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-tint">
                    <div className="h-full rounded-full bg-crema" style={{ width: `${maxTopItemRevenue === 0 ? 0 : Math.max((item.revenue / maxTopItemRevenue) * 100, 8)}%` }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="border-line bg-panel p-5">
          <div className="flex items-center gap-3">
            <div>
              <h2 className="text-xl font-semibold text-ink">Payment breakdown</h2>
            </div>
          </div>
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {paymentBreakdown.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line-strong bg-well p-6 text-sm text-ink-soft">
                Payment method analytics will appear after orders are completed.
              </div>
            ) : (
              paymentBreakdown.map((item) => (
                <div key={item.method} className="rounded-xl border border-line bg-well p-4">
                  <div className="text-sm text-ink-soft">{item.method}</div>
                  <div className="mt-3 text-xl font-semibold text-ink">{formatReportMoney(item.revenue, currency)}</div>
                  <div className="mt-1 text-sm text-ink-soft">{item.orders} orders</div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="border-line bg-panel p-5">
          <div className="flex items-center gap-3">
            <div>
              <h2 className="text-xl font-semibold text-ink">Sales by category</h2>
            </div>
          </div>
          <div className="mt-5 space-y-4">
            {categoryBreakdown.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line-strong bg-well p-6 text-sm text-ink-soft">
                Category analytics will appear once products with categories are sold.
              </div>
            ) : (
              categoryBreakdown.map((item) => (
                <div key={item.category} className="space-y-2">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-ink">{item.category}</span>
                    <span className="text-ink-soft">
                      {item.quantity} sold / {formatReportMoney(item.revenue, currency)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-tint">
                    <div className="h-full rounded-full bg-crema" style={{ width: `${maxCategoryRevenue === 0 ? 0 : Math.max((item.revenue / maxCategoryRevenue) * 100, 10)}%` }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </section>

      <Card className="border-line bg-panel p-5 print:border-none print:p-0">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between print:hidden">
          <div>
            <h2 className="text-xl font-semibold text-ink">Transactions</h2>
          </div>
          <div className="field-bare flex items-center gap-3 rounded-xl border border-line bg-panel px-4 py-3 md:w-80">
            <Search className="h-4 w-4 text-ink-mute" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search order, queue, payment, email, reference, or note"
              className="w-full border-0 bg-transparent p-0 text-sm outline-none"
            />
            {query ? (
              <button type="button" onClick={() => setQuery("")} className="rounded-full p-1 text-ink-mute hover:bg-tint">
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        </div>

        {salesOrdersQuery.isFetching && (salesOrdersQuery.data?.data.length ?? 0) > 0 ? (
          <div className="mt-4 text-sm text-ink-mute print:hidden">Refreshing transactions in the background...</div>
        ) : null}

        {ordersCount === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-line-strong bg-well p-6 text-sm text-ink-soft">
            Orders completed from the POS will populate this report automatically.
          </div>
        ) : salesOrdersQuery.isLoading && !salesOrdersQuery.data ? (
          <div className="mt-5">
            <TableSkeleton rows={6} columns={6} />
          </div>
        ) : salesOrdersQuery.isError ? (
          <div className="mt-5">
            <PageErrorState title="Transaction list unavailable" message={salesOrdersQuery.error.message} onRetry={() => void salesOrdersQuery.refetch()} />
          </div>
        ) : transactionRows.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-line-strong bg-well p-6 text-sm text-ink-soft">
            {salesListMessage}
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto rounded-xl border border-line print:overflow-visible">
            <table className="min-w-full text-left text-sm">
              <thead className="sticky top-0 bg-well text-ink-soft">
                <tr>
                  <th className="px-4 py-3 font-semibold">Order</th>
                  <th className="px-4 py-3 font-semibold">Queue</th>
                  <th className="px-4 py-3 font-semibold">Cashier</th>
                  <th className="px-4 py-3 font-semibold">Payment</th>
                  <th className="px-4 py-3 font-semibold">Items</th>
                  <th className="px-4 py-3 font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {transactionRows.map((order) => (
                  <tr key={order.id} className="border-t border-line align-top">
                    <td className="px-4 py-4">
                      <div className="font-semibold text-ink">{order.orderNumber}</div>
                      <div className="mt-1 text-xs text-ink-mute">{formatBusinessDateTime(order.createdAt)}</div>
                    </td>
                    <td className="px-4 py-4">
                      {order.queueNumber ? (
                        <span className="rounded-full border border-line-strong bg-well px-3 py-1 text-xs font-semibold text-crema">
                          {order.queueNumber}
                        </span>
                      ) : (
                        <span className="text-xs text-ink-mute">Legacy</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-medium text-ink">{order.cashierName}</div>
                      <div className="mt-1 text-xs text-ink-mute">{order.customerEmail ?? "No customer email"}</div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-medium uppercase text-ink">{order.paymentMethod}</div>
                      <div className="mt-1 text-xs text-ink-mute">{order.paymentReference ?? "No reference"}</div>
                    </td>
                    <td className="px-4 py-4">
                      {order.items.length === 0 ? (
                        <div className="text-ink-mute">No items recorded</div>
                      ) : (
                        <div className="space-y-1 text-ink-soft">
                          {order.items.map((item) => (
                            <div key={item.id}>
                              {item.productName} x{item.quantity}
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 font-semibold text-ink">{formatReportMoney(order.grandTotal, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-5 print:hidden">
          <PaginationControls
            page={salesOrdersQuery.data?.meta.page ?? page}
            totalPages={salesOrdersQuery.data?.meta.totalPages ?? 0}
            label={salesOrdersQuery.data ? `Page ${salesOrdersQuery.data.meta.page}${salesOrdersQuery.data.meta.totalPages > salesOrdersQuery.data.meta.page ? " / more available" : ""}` : undefined}
            onPageChange={setPage}
          />
        </div>
      </Card>

      <div className="hidden text-center text-sm text-ink-soft print:block">
        Sales report generated on {formatBusinessDateTime(generatedAt)}
      </div>
    </div>
  );
}
