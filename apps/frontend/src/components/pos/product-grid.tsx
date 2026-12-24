import { useDeferredValue, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Minus, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { toast } from "sonner";
import type { CartItemAddon, CategoryRecord, MenuProduct } from "@cafe/shared-types";
import { ProductImage } from "@/components/products/ProductImage";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { useCafeSettings } from "@/hooks/use-cafe-settings";
import { formatMoney } from "@/lib/money";
import { apiClient } from "@/services/api-client";
import { usePosStore } from "@/stores/pos-store";
import { cn } from "@/utils/cn";

type ProductGridProps = {
  products: MenuProduct[];
  categories: CategoryRecord[];
};

export function ProductGrid({ products, categories }: ProductGridProps) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedProduct, setSelectedProduct] = useState<MenuProduct | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const deferredQuery = useDeferredValue(query);
  const currency = useCafeSettings().data?.currency;
  const cart = usePosStore((state) => state.cart);
  const addItem = usePosStore((state) => state.addItem);

  useEffect(() => {
    const handleKeydown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const isTyping = target.closest("input, textarea, select, [role=dialog]");

      if (event.key === "/" && !isTyping) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
  }, []);

  const normalizedQuery = deferredQuery.trim().toLowerCase();
  const filtered = products.filter(
    (product) =>
      (selectedCategory === "all" || product.categoryId === selectedCategory) &&
      `${product.name} ${product.category} ${product.sku} ${product.description}`.toLowerCase().includes(normalizedQuery)
  );

  const pick = (product: MenuProduct) => {
    if (product.hasAddons) {
      setSelectedProduct(product);
    } else if (!addItem(product)) {
      toast.error(`Only ${product.stockQuantity} ${product.name} left in stock.`);
    }
  };

  return (
    <section aria-label="Menu" className="min-w-0">
      <div className="field-bare flex h-12 items-center gap-3 rounded-lg border border-line-strong bg-well px-3">
        <Search className="h-5 w-5 shrink-0 text-ink-mute" aria-hidden="true" />
        <input
          ref={searchRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-full w-full min-w-0"
          placeholder="Search name or SKU"
          aria-label="Search the menu"
        />
        {query ? (
          <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="rounded p-1.5 text-ink-soft hover:bg-tint">
            <X className="h-4 w-4" />
          </button>
        ) : (
          <kbd className="hidden rounded border border-line-strong px-1.5 font-mono text-xs text-ink-mute lg:block">/</kbd>
        )}
      </div>

      <div className="-mx-4 mt-3 flex gap-1 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0" role="group" aria-label="Category">
        {[{ id: "all", name: "All" }, ...categories].map((category) => (
          <button
            key={category.id}
            type="button"
            aria-pressed={selectedCategory === category.id}
            onClick={() => setSelectedCategory(category.id)}
            className={cn(
              "h-10 shrink-0 rounded-lg px-3.5 text-[15px] font-medium transition-colors",
              selectedCategory === category.id ? "bg-ink text-canvas" : "text-ink-soft hover:bg-tint hover:text-ink"
            )}
          >
            {category.name}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="mt-10 text-center text-ink-soft">Nothing on the menu matches{query ? ` "${query}"` : " this category"}.</p>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {filtered.map((product) => {
            const inCart = cart.filter((item) => item.product.id === product.id).reduce((sum, item) => sum + item.quantity, 0);
            const soldOut = product.stockQuantity <= 0;
            const isLow = product.stockQuantity <= product.lowStockThreshold;

            return (
              <button
                key={product.id}
                type="button"
                onClick={() => pick(product)}
                disabled={soldOut}
                className={cn(
                  "relative flex min-w-0 flex-col overflow-hidden rounded-xl border bg-panel text-left transition-[border-color,transform] active:scale-[0.98] disabled:opacity-50",
                  inCart > 0 ? "border-crema" : "border-line hover:border-line-strong"
                )}
              >
                <ProductImage src={product.imageUrl} alt={product.name} className="aspect-[3/2] w-full" />
                <span className="flex flex-1 flex-col p-3">
                  <span className="font-semibold leading-snug">{product.name}</span>
                  <span className="mt-auto flex items-center justify-between gap-2 pt-1.5 text-sm">
                    <span className="font-mono text-ink-soft">{formatMoney(product.price, currency)}</span>
                    {isLow ? (
                      <span className="font-medium text-danger">{soldOut ? "Sold out" : `${product.stockQuantity} left`}</span>
                    ) : product.hasAddons ? (
                      <SlidersHorizontal className="h-4 w-4 text-ink-mute" role="img" aria-label="Has add-ons" />
                    ) : null}
                  </span>
                </span>
                {inCart > 0 ? (
                  <span className="absolute right-2 top-2 grid h-7 min-w-7 place-items-center rounded-full bg-crema px-1.5 text-sm font-bold text-crema-ink">
                    {inCart}
                    <span className="sr-only"> on this ticket</span>
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      )}

      {selectedProduct ? <AddonDialog product={selectedProduct} currency={currency} onClose={() => setSelectedProduct(null)} /> : null}
    </section>
  );
}

function AddonDialog({ product, currency, onClose }: { product: MenuProduct; currency?: string; onClose: () => void }) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const addItem = usePosStore((state) => state.addItem);
  const addonsQuery = useQuery({
    queryKey: ["product-addons", product.id],
    queryFn: () => apiClient.productAddons(product.id)
  });

  const addons: CartItemAddon[] = (addonsQuery.data ?? [])
    .map((addon) => ({ addonId: addon.id, name: addon.name, priceDelta: addon.priceDelta, quantity: quantities[addon.id] ?? 0 }))
    .filter((addon) => addon.quantity > 0);
  const price = product.price + addons.reduce((sum, addon) => sum + addon.priceDelta * addon.quantity, 0);
  const setQuantity = (id: string, quantity: number) => setQuantities((state) => ({ ...state, [id]: Math.max(quantity, 0) }));

  return (
    <Modal title={`Add-ons for ${product.name}`} onClose={onClose}>
      <Card className="flex max-h-[90dvh] w-full max-w-md flex-col">
        <div className="flex items-center gap-4 border-b border-line p-5">
          <ProductImage src={product.imageUrl} alt={product.name} className="h-16 w-20 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-semibold">{product.name}</h2>
            <p className="font-mono text-sm text-ink-soft">{formatMoney(product.price, currency)}</p>
          </div>
          <button type="button" aria-label="Close" className="self-start rounded p-1.5 text-ink-soft hover:bg-tint" onClick={onClose}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <ul className="min-h-0 flex-1 divide-y divide-line overflow-y-auto px-5">
          {addonsQuery.isLoading ? <li className="py-5 text-ink-soft">Loading add-ons...</li> : null}
          {addonsQuery.isError ? <li className="py-5 text-danger">{addonsQuery.error.message}</li> : null}
          {(addonsQuery.data ?? []).map((addon) => {
            const quantity = quantities[addon.id] ?? 0;

            return (
              <li key={addon.id} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <div className="font-medium">{addon.name}</div>
                  <div className="font-mono text-sm text-ink-soft">+{formatMoney(addon.priceDelta, currency)}</div>
                </div>
                <div className="flex items-center">
                  <button
                    type="button"
                    aria-label={`Remove one ${addon.name}`}
                    disabled={quantity === 0}
                    onClick={() => setQuantity(addon.id, quantity - 1)}
                    className="grid h-11 w-11 place-items-center rounded-lg text-ink-soft hover:bg-tint disabled:opacity-30"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-6 text-center font-mono" aria-live="polite">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`Add one ${addon.name}`}
                    onClick={() => setQuantity(addon.id, quantity + 1)}
                    className="grid h-11 w-11 place-items-center rounded-lg text-crema hover:bg-tint"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="border-t border-line p-5">
          <Button
            type="button"
            size="lg"
            className="w-full justify-between"
            disabled={addonsQuery.isLoading}
            onClick={() => {
              if (!addItem(product, addons)) {
                toast.error(`Only ${product.stockQuantity} ${product.name} left in stock.`);
                return;
              }
              onClose();
            }}
          >
            <span>Add to ticket</span>
            <span className="font-mono">{formatMoney(price, currency)}</span>
          </Button>
        </div>
      </Card>
    </Modal>
  );
}
