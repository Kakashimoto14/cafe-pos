import { useEffect, useRef, useState } from "react";
import { ProductArt } from "@/components/products/ProductArt";
import { cn } from "@/utils/cn";

type ShelfId = "beans" | "milk" | "matcha" | "dough";

const shelf: Array<{ id: ShelfId; name: string; unit: string; full: number }> = [
  { id: "beans", name: "Coffee beans", unit: "g", full: 144 },
  { id: "milk", name: "Fresh milk", unit: "ml", full: 1440 },
  { id: "matcha", name: "Matcha powder", unit: "g", full: 48 },
  { id: "dough", name: "Croissant dough", unit: "pcs", full: 6 }
];

const menu: Array<{ name: string; price: number; uses: Partial<Record<ShelfId, number>> }> = [
  { name: "Latte", price: 165, uses: { beans: 18, milk: 180 } },
  { name: "Matcha Latte", price: 195, uses: { matcha: 8, milk: 180 } },
  { name: "Iced Coffee", price: 150, uses: { beans: 18 } },
  { name: "Croissant", price: 110, uses: { dough: 1 } }
];

const peso = (value: number) => value.toLocaleString("en-PH", { minimumFractionDigits: 2 });

/** A working slice of the product for the front page: each item rung up comes off the shelf. */
export function CounterPreview() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const touched = useRef(false);

  const add = (name: string) => setCounts((current) => ({ ...current, [name]: (current[name] ?? 0) + 1 }));

  useEffect(() => {
    const timers = [
      window.setTimeout(() => !touched.current && add("Latte"), 700),
      window.setTimeout(() => !touched.current && add("Croissant"), 1600)
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const used = (id: ShelfId) => menu.reduce((sum, item) => sum + (item.uses[id] ?? 0) * (counts[item.name] ?? 0), 0);
  const left = Object.fromEntries(shelf.map((item) => [item.id, item.full - used(item.id)])) as Record<ShelfId, number>;
  const lines = Object.entries(counts).map(([name, quantity]) => ({ ...menu.find((item) => item.name === name)!, quantity }));
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const vat = Math.round(subtotal * 12) / 100;

  return (
    <div className="w-full max-w-[600px]">
      <div className="grid grid-cols-4 gap-2" role="group" aria-label="Ring up an item">
        {menu.map((item) => {
          const soldOut = Object.entries(item.uses).some(([id, amount]) => left[id as ShelfId] < amount);

          return (
            <button
              key={item.name}
              type="button"
              disabled={soldOut}
              onClick={() => {
                touched.current = true;
                add(item.name);
              }}
              className="rounded-xl border border-line bg-panel px-1 pb-3 pt-3 text-center transition-[border-color,transform] hover:border-crema active:scale-[0.97] disabled:opacity-45 disabled:hover:border-line sm:px-2"
            >
              <ProductArt name={item.name} className="mx-auto h-14 w-auto sm:h-20" />
              <span className="mt-2 block text-[13px] font-semibold leading-tight sm:text-[15px]">{item.name}</span>
              <span className="mt-1 block font-mono text-xs text-ink-soft sm:text-sm">{soldOut ? "Sold out" : `₱${item.price}`}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 grid items-start gap-3 sm:grid-cols-[1.08fr_1fr]">
        <div className="ticket-edge order-2 min-h-[272px] bg-paper px-5 pb-8 pt-5 font-mono text-[13px] text-paper-ink sm:order-1" aria-live="polite">
          <div className="flex items-baseline justify-between border-b border-dashed border-paper-line pb-3">
            <span className="text-2xl font-medium tracking-tight">Q018</span>
            <span className="text-paper-soft">Dine in</span>
          </div>
          <ul className="min-h-[104px] py-3">
            {lines.length === 0 ? <li className="text-paper-soft">Tap an item to ring it up.</li> : null}
            {lines.map((line) => (
              <li key={line.name} className="line-in flex justify-between gap-3 py-0.5">
                <span>
                  {line.quantity} {line.name}
                </span>
                <span>{peso(line.price * line.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="space-y-0.5 border-t border-dashed border-paper-line pt-3">
            <div className="flex justify-between text-paper-soft">
              <span>VAT 12%</span>
              <span>{peso(vat)}</span>
            </div>
            <div className="flex justify-between text-lg font-medium">
              <span>Total</span>
              <span>{peso(subtotal + vat)}</span>
            </div>
          </div>
        </div>

        <div className="order-1 rounded-xl border border-line bg-panel p-5 sm:order-2">
          <div className="flex items-baseline justify-between">
            <h2 className="font-semibold">Stockroom</h2>
            <button
              type="button"
              className="text-sm font-medium text-ink-mute hover:text-ink"
              onClick={() => {
                touched.current = true;
                setCounts({});
              }}
            >
              Refill
            </button>
          </div>
          <ul className="mt-4 space-y-4">
            {shelf.map((item) => {
              const share = left[item.id] / item.full;

              return (
                <li key={item.id}>
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="text-ink-soft">{item.name}</span>
                    <span className={cn("font-mono", share <= 0.25 ? "text-danger" : "text-ink")}>
                      {left[item.id].toLocaleString("en-PH")} {item.unit}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-tint">
                    <div
                      className={cn("h-full origin-left rounded-full transition-transform duration-500 ease-out", share <= 0.25 ? "bg-danger" : "bg-crema")}
                      style={{ transform: `scaleX(${share})` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
