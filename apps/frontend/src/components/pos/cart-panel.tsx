import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Minus, Plus, Printer, X } from "lucide-react";
import { toast } from "sonner";
import type { CafeSettings, PaymentProvider } from "@cafe/shared-types";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { useCafeSettings } from "@/hooks/use-cafe-settings";
import { formatMoney, suggestTender } from "@/lib/money";
import { apiClient } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth-store";
import { type CartItem, usePosStore } from "@/stores/pos-store";
import { cn } from "@/utils/cn";

const channels = [
  { value: "dine_in", label: "Dine in" },
  { value: "takeout", label: "Takeout" },
  { value: "delivery", label: "Delivery" }
] as const;

const paymentMethods: Array<{ value: PaymentProvider; label: string }> = [
  { value: "cash", label: "Cash" },
  { value: "gcash", label: "GCash" },
  { value: "maya", label: "Maya" },
  { value: "card", label: "Card" },
  { value: "qr", label: "QR" },
  { value: "instapay", label: "InstaPay" },
  { value: "other", label: "Other" }
];

const REFERENCE_METHODS: PaymentProvider[] = ["gcash", "qr", "instapay"];

type CompletedOrder = { id: string; orderNumber: string; queueNumber?: string; grandTotal: number; changeDue: number };

const lineTotal = (item: CartItem) =>
  (item.product.price + item.addons.reduce((sum, addon) => sum + addon.priceDelta * addon.quantity, 0)) * item.quantity;

function getCheckoutErrorMessage(error: Error) {
  const message = error.message || "Something went wrong while completing the order.";

  if (/insufficient stock/i.test(message)) {
    return message;
  }

  if (/insufficient ingredient stock/i.test(message)) {
    return message;
  }

  if (/payment reference/i.test(message)) {
    return "Enter the wallet or bank reference number before completing this order.";
  }

  if (/cash tendered/i.test(message)) {
    return "Enter a cash amount that covers the full order total.";
  }

  if (/discount/i.test(message)) {
    return message;
  }

  if (/customer email/i.test(message)) {
    return "Enter a valid customer email address or leave the field blank.";
  }

  if (/ambiguous|column reference/i.test(message)) {
    return "Checkout hit a database configuration issue. Please refresh and try again.";
  }

  return message;
}

function TicketTotals({ settings }: { settings?: CafeSettings }) {
  const summary = usePosStore((state) => state.paymentSummary);
  const discount = usePosStore((state) => state.selectedDiscount);
  const taxRate = usePosStore((state) => state.taxRate);
  const currency = settings?.currency;

  return (
    <dl className="space-y-1 font-mono text-sm text-paper-soft">
      <div className="flex justify-between">
        <dt>Subtotal</dt>
        <dd>{formatMoney(summary.subtotal, currency)}</dd>
      </div>
      {discount ? (
        <div className="flex justify-between gap-3">
          <dt>{discount.name}</dt>
          <dd>-{formatMoney(summary.discountTotal, currency)}</dd>
        </div>
      ) : null}
      <div className="flex justify-between">
        <dt>
          {settings?.taxLabel ?? "VAT"} {taxRate}%
        </dt>
        <dd>{formatMoney(summary.taxTotal, currency)}</dd>
      </div>
      <div className="flex items-baseline justify-between pt-1 text-xl font-medium text-paper-ink">
        <dt>Total</dt>
        <dd>{formatMoney(summary.grandTotal, currency)}</dd>
      </div>
    </dl>
  );
}

function Ticket({ settings, onCharge, className }: { settings?: CafeSettings; onCharge: () => void; className?: string }) {
  const cart = usePosStore((state) => state.cart);
  const channel = usePosStore((state) => state.channel);
  const setChannel = usePosStore((state) => state.setChannel);
  const updateItemQuantity = usePosStore((state) => state.updateItemQuantity);
  const clearCart = usePosStore((state) => state.clearCart);
  const currency = settings?.currency;

  const changeQuantity = (item: CartItem, quantity: number) => {
    if (quantity > item.quantity) {
      const sameProduct = cart.filter((entry) => entry.product.id === item.product.id).reduce((sum, entry) => sum + entry.quantity, 0);
      if (sameProduct >= item.product.stockQuantity) {
        toast.error(`Only ${item.product.stockQuantity} ${item.product.name} left in stock.`);
        return;
      }
    }
    updateItemQuantity(item.key, quantity);
  };

  return (
    <div className={cn("ticket-edge flex flex-col bg-paper text-paper-ink", className)}>
      <div className="flex items-center justify-between px-5 pt-5">
        <h2 className="text-lg font-semibold">Ticket</h2>
        {cart.length > 0 ? (
          <button type="button" className="rounded px-2 py-1 text-sm font-medium text-paper-soft hover:text-paper-ink" onClick={clearCart}>
            Clear
          </button>
        ) : null}
      </div>

      <div role="group" aria-label="Order type" className="mx-5 mt-3 grid grid-cols-3 border border-paper-line">
        {channels.map((item) => (
          <button
            key={item.value}
            type="button"
            aria-pressed={channel === item.value}
            onClick={() => setChannel(item.value)}
            className={cn("h-10 text-sm font-medium", channel === item.value ? "bg-paper-ink text-paper" : "text-paper-soft hover:text-paper-ink")}
          >
            {item.label}
          </button>
        ))}
      </div>

      <ul className="mt-2 min-h-0 flex-1 overflow-y-auto px-5">
        {cart.length === 0 ? <li className="py-10 text-center text-paper-soft">Tap an item to start a ticket.</li> : null}
        {cart.map((item) => (
          <li key={item.key} className="line-in border-b border-dashed border-paper-line py-3 last:border-0">
            <div className="flex justify-between gap-3">
              <span className="font-semibold leading-snug">{item.product.name}</span>
              <span className="font-mono text-sm leading-6">{formatMoney(lineTotal(item), currency)}</span>
            </div>
            {item.addons.map((addon) => (
              <div key={addon.addonId} className="text-sm text-paper-soft">
                + {addon.name}
                {addon.quantity > 1 ? ` x${addon.quantity}` : ""}
              </div>
            ))}
            <div className="mt-1.5 flex items-center">
              <button
                type="button"
                aria-label={item.quantity === 1 ? `Remove ${item.product.name}` : `One less ${item.product.name}`}
                onClick={() => changeQuantity(item, item.quantity - 1)}
                className="grid h-9 w-10 place-items-center border border-paper-line hover:border-paper-ink"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center font-mono">{item.quantity}</span>
              <button
                type="button"
                aria-label={`One more ${item.product.name}`}
                onClick={() => changeQuantity(item, item.quantity + 1)}
                className="grid h-9 w-10 place-items-center border border-paper-line hover:border-paper-ink"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="mx-5 border-t border-dashed border-paper-line pb-8 pt-3">
        <TicketTotals settings={settings} />
        <button
          type="button"
          onClick={onCharge}
          disabled={cart.length === 0}
          className="mt-4 h-14 w-full rounded-lg bg-paper-ink text-base font-semibold text-paper transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          Charge
        </button>
      </div>
    </div>
  );
}

function Checkout({ settings, onClose, onCompleted }: { settings?: CafeSettings; onClose: () => void; onCompleted: (order: CompletedOrder) => void }) {
  const queryClient = useQueryClient();
  const role = useAuthStore((state) => state.user?.role);
  const [orderNotes, setOrderNotes] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const cart = usePosStore((state) => state.cart);
  const channel = usePosStore((state) => state.channel);
  const selectedDiscount = usePosStore((state) => state.selectedDiscount);
  const payment = usePosStore((state) => state.paymentDraft);
  const total = usePosStore((state) => state.paymentSummary.grandTotal);
  const setDiscount = usePosStore((state) => state.setDiscount);
  const setPaymentMethod = usePosStore((state) => state.setPaymentMethod);
  const setAmountTendered = usePosStore((state) => state.setAmountTendered);
  const setReferenceNumber = usePosStore((state) => state.setReferenceNumber);
  const setPaymentNotes = usePosStore((state) => state.setPaymentNotes);
  const clearCart = usePosStore((state) => state.clearCart);
  const currency = settings?.currency;
  const isCash = payment.method === "cash";
  const needsReference = (settings?.requirePaymentReference ?? true) && REFERENCE_METHODS.includes(payment.method);
  const change = Number((payment.amountTendered - total).toFixed(2));

  const discountsQuery = useQuery({
    queryKey: ["discounts", "active"],
    queryFn: () => apiClient.discounts({ activeOnly: true })
  });
  // The order RPC rejects discounts outside the operator's role, so do not offer them.
  const discounts = (discountsQuery.data ?? []).filter((discount) => role && discount.allowedRoles.includes(role));

  const blockedReason = isCash && change < 0 ? "The cash received is less than the total." : needsReference && !payment.referenceNumber.trim() ? "Enter the payment reference to continue." : null;

  const orderMutation = useMutation({
    mutationFn: async () => {
      const result = await apiClient.createOrder({
        order_type: channel,
        payment_method: payment.method,
        customer_email: customerEmail.trim() || undefined,
        discount_id: selectedDiscount?.id,
        amount_paid: isCash ? payment.amountTendered : undefined,
        payment_reference: payment.referenceNumber.trim() || undefined,
        payment_notes: payment.notes.trim() || undefined,
        notes: orderNotes.trim() || undefined,
        items: cart.map((item) => ({
          product_id: item.product.id,
          quantity: item.quantity,
          addons: item.addons.map((addon) => ({ addon_id: addon.addonId, quantity: addon.quantity }))
        }))
      });

      return { ...result, changeDue: isCash ? Number(Math.max(payment.amountTendered - result.grandTotal, 0).toFixed(2)) : 0 };
    },
    onSuccess: (result) => {
      if (settings?.autoPrintReceipt) {
        window.open(`/orders/${result.id}/receipt`, "_blank", "noopener,noreferrer");
      }
      clearCart();
      onCompleted(result);
      for (const key of ["orders", "dashboard", "products", "inventory", "inventory-adjustments", "ingredients", "ingredient-adjustments", "sales-summary", "sales-transactions"]) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
    }
  });

  return (
    <Modal title="Checkout" onClose={onClose}>
      <form
        className="w-full max-w-4xl"
        onSubmit={(event) => {
          event.preventDefault();
          if (!blockedReason && !orderMutation.isPending) {
            orderMutation.mutate();
          }
        }}
      >
        <Card className="grid md:grid-cols-[minmax(0,1fr)_330px]">
          <div className="space-y-6 p-5 md:p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl">Checkout</h2>
              <button type="button" aria-label="Back to the ticket" className="rounded p-2 text-ink-soft hover:bg-tint md:hidden" onClick={onClose}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <fieldset>
              <legend className="text-sm font-medium text-ink-soft">Payment</legend>
              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {paymentMethods.map((method) => (
                  <button
                    key={method.value}
                    type="button"
                    aria-pressed={payment.method === method.value}
                    onClick={() => setPaymentMethod(method.value)}
                    className={cn(
                      "h-12 rounded-lg border font-semibold transition-colors",
                      payment.method === method.value ? "border-crema bg-crema text-crema-ink" : "border-line-strong text-ink-soft hover:text-ink"
                    )}
                  >
                    {method.label}
                  </button>
                ))}
              </div>
            </fieldset>

            {isCash ? (
              <div>
                <label className="space-y-2">
                  <span className="text-sm font-medium text-ink-soft">Cash received</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    value={payment.amountTendered || ""}
                    onChange={(event) => setAmountTendered(Number(event.target.value))}
                    className="h-14 w-full rounded-lg px-4 font-mono text-xl"
                  />
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[total, ...suggestTender(total)].map((amount, index) => (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => setAmountTendered(amount)}
                      className={cn(
                        "h-11 rounded-lg border px-4 font-mono text-sm transition-colors",
                        payment.amountTendered === amount ? "border-crema text-crema" : "border-line text-ink-soft hover:border-line-strong hover:text-ink"
                      )}
                    >
                      {index === 0 ? "Exact" : amount.toLocaleString("en-PH")}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <label className="space-y-2">
                <span className="text-sm font-medium text-ink-soft">{needsReference ? "Payment reference" : "Payment reference (optional)"}</span>
                <input
                  value={payment.referenceNumber}
                  onChange={(event) => setReferenceNumber(event.target.value)}
                  className="h-14 w-full rounded-lg px-4 font-mono text-lg"
                />
              </label>
            )}

            <fieldset>
              <legend className="text-sm font-medium text-ink-soft">Discount</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {[null, ...discounts].map((discount) => {
                  const selected = (selectedDiscount?.id ?? null) === (discount?.id ?? null);

                  return (
                    <button
                      key={discount?.id ?? "none"}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setDiscount(discount)}
                      className={cn(
                        "h-11 rounded-lg border px-3.5 text-sm font-medium transition-colors",
                        selected ? "border-crema bg-tint text-ink" : "border-line text-ink-soft hover:border-line-strong hover:text-ink"
                      )}
                    >
                      {discount ? `${discount.name} ${discount.valueType === "percent" ? `${discount.valueAmount}%` : formatMoney(discount.valueAmount, currency)}` : "None"}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <details className="group">
              <summary className="cursor-pointer text-sm font-medium text-ink-soft hover:text-ink">Add a note or email the receipt</summary>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <label className="space-y-2">
                  <span className="text-sm font-medium text-ink-soft">Order note</span>
                  <input value={orderNotes} onChange={(event) => setOrderNotes(event.target.value)} className="h-11 w-full rounded-lg px-3" />
                </label>
                <label className="space-y-2">
                  <span className="text-sm font-medium text-ink-soft">Guest email</span>
                  <input
                    type="email"
                    autoComplete="off"
                    value={customerEmail}
                    onChange={(event) => setCustomerEmail(event.target.value)}
                    className="h-11 w-full rounded-lg px-3"
                  />
                </label>
                {isCash ? null : (
                  <label className="space-y-2 sm:col-span-2">
                    <span className="text-sm font-medium text-ink-soft">Payment note</span>
                    <input value={payment.notes} onChange={(event) => setPaymentNotes(event.target.value)} className="h-11 w-full rounded-lg px-3" />
                  </label>
                )}
              </div>
            </details>
          </div>

          <div className="flex flex-col bg-paper p-5 text-paper-ink md:rounded-r-xl md:p-6">
            <ul className="hidden max-h-52 space-y-1.5 overflow-y-auto border-b border-dashed border-paper-line pb-4 text-sm md:block">
              {cart.map((item) => (
                <li key={item.key} className="flex justify-between gap-3">
                  <span>
                    {item.quantity} {item.product.name}
                    {item.addons.length > 0 ? <span className="block text-paper-soft">+ {item.addons.map((addon) => addon.name).join(", ")}</span> : null}
                  </span>
                  <span className="font-mono">{formatMoney(lineTotal(item), currency)}</span>
                </li>
              ))}
            </ul>
            <div className="md:mt-4">
              <TicketTotals settings={settings} />
            </div>
            {isCash ? (
              <div className="mt-4 flex items-baseline justify-between border-t border-dashed border-paper-line pt-3 font-mono" aria-live="polite">
                <span className="text-sm text-paper-soft">Change</span>
                <span className="text-3xl font-medium tracking-tight">{formatMoney(Math.max(change, 0), currency)}</span>
              </div>
            ) : null}
            <div className="mt-auto pt-5">
              {orderMutation.isError ? (
                <p role="alert" className="mb-3 text-sm font-medium text-[#a03018]">
                  {getCheckoutErrorMessage(orderMutation.error)}
                </p>
              ) : blockedReason ? (
                <p className="mb-3 text-sm text-paper-soft">{blockedReason}</p>
              ) : null}
              <button
                type="submit"
                disabled={Boolean(blockedReason) || orderMutation.isPending || cart.length === 0}
                className="h-14 w-full rounded-lg bg-paper-ink text-base font-semibold text-paper transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                {orderMutation.isPending ? "Saving order..." : "Complete order"}
              </button>
              <button type="button" onClick={onClose} className="mt-1 hidden h-11 w-full text-sm font-medium text-paper-soft hover:text-paper-ink md:block">
                Back to ticket
              </button>
            </div>
          </div>
        </Card>
      </form>
    </Modal>
  );
}

function OrderComplete({ order, currency, onClose }: { order: CompletedOrder; currency?: string; onClose: () => void }) {
  return (
    <Modal title={`Order ${order.orderNumber} complete`} onClose={onClose}>
      <div className="w-full max-w-sm">
        <div className="ticket-edge bg-paper px-6 pb-10 pt-7 text-center text-paper-ink">
          <p className="text-paper-soft">Order complete. Call out</p>
          <p className="mt-1 font-mono text-7xl font-medium tracking-tighter">{order.queueNumber ?? order.orderNumber}</p>
          <dl className="mt-6 space-y-1 border-t border-dashed border-paper-line pt-4 font-mono text-sm">
            <div className="flex justify-between">
              <dt className="text-paper-soft">Order</dt>
              <dd>{order.orderNumber}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-paper-soft">Total</dt>
              <dd>{formatMoney(order.grandTotal, currency)}</dd>
            </div>
            {order.changeDue > 0 ? (
              <div className="flex items-baseline justify-between text-lg font-medium">
                <dt>Change</dt>
                <dd>{formatMoney(order.changeDue, currency)}</dd>
              </div>
            ) : null}
          </dl>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <a href={`/orders/${order.id}/receipt`} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "secondary", size: "lg" })}>
            <Printer className="mr-2 h-4 w-4" aria-hidden="true" />
            Receipt
          </a>
          <Button type="button" size="lg" onClick={onClose} autoFocus>
            Next order
          </Button>
        </div>
      </div>
    </Modal>
  );
}

type Step = "ticket" | "checkout" | null;

export function CartPanel() {
  const settings = useCafeSettings().data;
  const [step, setStep] = useState<Step>(null);
  const [completedOrder, setCompletedOrder] = useState<CompletedOrder | null>(null);
  const itemCount = usePosStore((state) => state.cart.reduce((sum, item) => sum + item.quantity, 0));
  const total = usePosStore((state) => state.paymentSummary.grandTotal);
  const isCash = usePosStore((state) => state.paymentDraft.method === "cash");
  const setTaxRate = usePosStore((state) => state.setTaxRate);
  const setAmountTendered = usePosStore((state) => state.setAmountTendered);

  useEffect(() => {
    setTaxRate(settings?.taxRate ?? 12);
  }, [setTaxRate, settings?.taxRate]);

  const openCheckout = () => {
    if (itemCount === 0 || completedOrder) {
      return;
    }
    if (isCash) {
      setAmountTendered(total);
    }
    setStep("checkout");
  };

  const openCheckoutRef = useRef(openCheckout);
  useEffect(() => {
    openCheckoutRef.current = openCheckout;
  });

  useEffect(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      const inDialog = (event.target as HTMLElement).closest?.("[role=dialog]");
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !inDialog) {
        openCheckoutRef.current();
      }
    };

    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
  }, []);

  return (
    <>
      <aside aria-label="Current ticket" className="sticky top-[76px] hidden lg:block">
        <Ticket settings={settings} onCharge={openCheckout} className="h-[calc(100dvh-8.5rem)] min-h-[440px]" />
      </aside>

      {itemCount > 0 && step === null ? (
        <button
          type="button"
          onClick={() => setStep("ticket")}
          className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 flex h-14 items-center justify-between rounded-lg bg-paper px-4 font-semibold text-paper-ink lg:hidden"
        >
          <span>
            Ticket, {itemCount} {itemCount === 1 ? "item" : "items"}
          </span>
          <span className="font-mono text-lg">{formatMoney(total, settings?.currency)}</span>
        </button>
      ) : null}

      {step === "ticket" ? (
        <Modal title="Current ticket" onClose={() => setStep(null)} className="content-end">
          <div className="w-full max-w-md">
            <div className="mb-2 flex justify-end">
              <Button type="button" variant="secondary" onClick={() => setStep(null)}>
                Back to menu
              </Button>
            </div>
            <Ticket settings={settings} onCharge={openCheckout} className="max-h-[80dvh]" />
          </div>
        </Modal>
      ) : null}

      {step === "checkout" ? (
        <Checkout
          settings={settings}
          onClose={() => setStep(null)}
          onCompleted={(order) => {
            setStep(null);
            setCompletedOrder(order);
          }}
        />
      ) : null}

      {completedOrder ? <OrderComplete order={completedOrder} currency={settings?.currency} onClose={() => setCompletedOrder(null)} /> : null}
    </>
  );
}
