import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ReceiptText, Search, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PaginationControls, PageEmptyState, PageErrorState, SectionCardSkeleton } from "@/components/ui/page-states";
import { useCafeSettings } from "@/hooks/use-cafe-settings";
import { BUSINESS_TIME_ZONE } from "@/lib/business-time";
import { formatOrderChannelLabel } from "@/lib/cafe-settings";
import { formatMoney } from "@/lib/money";
import { appQueryOptions, DEFAULT_ORDERS_PAGE_SIZE } from "@/lib/app-queries";

export function OrdersPage() {
  const currency = useCafeSettings().data?.currency;
  const [page, setPage] = useState(1);
  const limit = DEFAULT_ORDERS_PAGE_SIZE;
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedQuery(query.trim()), 300);
    return () => window.clearTimeout(timeoutId);
  }, [query]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery]);

  const ordersQuery = useQuery(
    appQueryOptions.orders({
      page,
      limit,
      search: debouncedQuery || undefined
    })
  );

  const orders = ordersQuery.data?.data ?? [];
  const meta = ordersQuery.data?.meta;

  if (ordersQuery.isLoading && orders.length === 0) {
    return <SectionCardSkeleton rows={4} />;
  }

  if (ordersQuery.isError) {
    return <PageErrorState title="Orders unavailable" message={ordersQuery.error.message} onRetry={() => void ordersQuery.refetch()} />;
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-3xl text-ink">Orders</h1>
        </div>
        <div className="field-bare flex w-full items-center gap-3 rounded-xl border border-line bg-panel px-4 py-3 md:max-w-md">
          <Search className="h-5 w-5 text-ink-mute" />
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
      </section>

      {ordersQuery.isFetching && orders.length > 0 ? (
        <div className="text-sm text-ink-mute">Refreshing recent tickets in the background...</div>
      ) : null}

      {orders.length === 0 ? (
        <PageEmptyState
          icon={<ReceiptText className="h-8 w-8" />}
          title={debouncedQuery ? "No matching orders found." : "No orders yet"}
          description={
            debouncedQuery
              ? "Try another order number, queue number, payment method, customer email, payment reference, or note."
              : "Orders created from the POS screen will appear here immediately."
          }
        />
      ) : (
        <Card>
          <ul className="divide-y divide-line">
            {orders.map((order) => (
              <li key={order.id} className="grid gap-x-6 gap-y-2 p-4 md:grid-cols-[150px_minmax(0,1fr)_auto_auto] md:items-center md:px-5">
                <div>
                  <div className="font-mono text-[15px]">{order.orderNumber}</div>
                  <div className="text-sm text-ink-soft">
                    {new Date(order.createdAt).toLocaleString("en-PH", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                      timeZone: BUSINESS_TIME_ZONE
                    })}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="font-medium">
                    {order.items.length === 0
                      ? "No line items recorded"
                      : order.items.map((item) => `${item.quantity} ${item.productName}`).join(", ")}
                  </div>
                  <div className="text-sm text-ink-soft">
                    {[
                      order.queueNumber,
                      formatOrderChannelLabel(order.orderType),
                      order.cashierName,
                      order.paymentReference ? `Ref ${order.paymentReference}` : null,
                      order.notes ? `Note: ${order.notes}` : null
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
                <div className="flex items-baseline gap-2 md:block md:text-right">
                  <div className="text-lg font-semibold">{formatMoney(order.grandTotal, currency)}</div>
                  <div className="text-sm text-ink-soft">
                    <span className="uppercase">{order.paymentMethod}</span>
                    {order.discountTotal > 0 ? `, ${formatMoney(order.discountTotal, currency)} off` : null}
                  </div>
                </div>
                <a
                  href={`/orders/${order.id}/receipt`}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Receipt for ${order.orderNumber}`}
                  className={buttonVariants({ variant: "secondary" })}
                >
                  Receipt
                </a>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <PaginationControls
        page={meta?.page ?? page}
        totalPages={meta?.totalPages ?? 0}
        label={meta ? `Page ${meta.page}${meta.totalPages > meta.page ? " / more available" : ""}` : undefined}
        onPageChange={setPage}
      />
    </div>
  );
}
