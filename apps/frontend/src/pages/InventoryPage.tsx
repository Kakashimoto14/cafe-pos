import { formatBusinessDateTime } from "@/lib/business-time";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Beaker, Download, History, PackagePlus, Printer, Search, SlidersHorizontal, X } from "lucide-react";
import type { IngredientAdjustmentType, IngredientFormValues, ProductAddonFormValues } from "@cafe/shared-types";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { PaginationControls, PageEmptyState, PageErrorState } from "@/components/ui/page-states";
import { Skeleton } from "@/components/ui/skeleton";
import { useCafeSettings } from "@/hooks/use-cafe-settings";
import { downloadInventoryReportCsv, formatReportMoney } from "@/lib/reporting";
import { apiClient } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth-store";
import { canManageInventory } from "@/utils/roles";

type InventoryTab = "ingredients" | "movement" | "recipes" | "addons";

const emptyIngredient: IngredientFormValues = {
  sku: "",
  name: "",
  category: "",
  unit: "",
  quantityOnHand: 0,
  lowStockThreshold: 0,
  costPerUnit: 0,
  supplier: "",
  isActive: true
};

const emptyAddon: ProductAddonFormValues = {
  name: "",
  sku: "",
  description: "",
  priceDelta: 0,
  isActive: true
};

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2
  }).format(value);
}

function numberValue(value: string) {
  const nextValue = Number(value);
  return Number.isFinite(nextValue) ? nextValue : 0;
}

export function InventoryPage() {
  const queryClient = useQueryClient();
  const settingsQuery = useCafeSettings();
  const user = useAuthStore((state) => state.user);
  const canEdit = canManageInventory(user?.role);
  const pageSize = 20;
  const [activeTab, setActiveTab] = useState<InventoryTab>("ingredients");
  const [ingredientPage, setIngredientPage] = useState(1);
  const [movementPage, setMovementPage] = useState(1);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [ingredientEditorOpen, setIngredientEditorOpen] = useState(false);
  const [addonEditorOpen, setAddonEditorOpen] = useState(false);
  const [ingredientForm, setIngredientForm] = useState<IngredientFormValues>(emptyIngredient);
  const [addonForm, setAddonForm] = useState<ProductAddonFormValues>(emptyAddon);
  const [movementForm, setMovementForm] = useState<{
    ingredientId: string;
    adjustmentType: Exclude<IngredientAdjustmentType, "sale">;
    quantity: number;
    reason: string;
  }>({
    ingredientId: "",
    adjustmentType: "stock_in",
    quantity: 1,
    reason: ""
  });
  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedRecipeIngredientId, setSelectedRecipeIngredientId] = useState("");
  const [recipeQuantity, setRecipeQuantity] = useState(1);
  const [selectedAddonId, setSelectedAddonId] = useState("");
  const [selectedAddonIngredientId, setSelectedAddonIngredientId] = useState("");
  const [addonIngredientQuantity, setAddonIngredientQuantity] = useState(1);
  const [linkAddonId, setLinkAddonId] = useState("");

  const ingredientsQuery = useQuery({
    queryKey: ["ingredients", "all"],
    queryFn: () => apiClient.ingredients()
  });

  const productsQuery = useQuery({
    queryKey: ["products", "all"],
    queryFn: () => apiClient.products()
  });

  const movementsQuery = useQuery({
    queryKey: ["ingredient-adjustments"],
    queryFn: () => apiClient.ingredientAdjustments(),
    enabled: activeTab === "movement"
  });

  const addonsQuery = useQuery({
    queryKey: ["product-addons", "all"],
    queryFn: () => apiClient.productAddons(),
    enabled: activeTab === "addons"
  });

  const recipeQuery = useQuery({
    queryKey: ["product-ingredients", selectedProductId],
    queryFn: () => apiClient.productIngredients(selectedProductId),
    enabled: activeTab === "recipes" && Boolean(selectedProductId)
  });

  const addonIngredientsQuery = useQuery({
    queryKey: ["addon-ingredients", selectedAddonId],
    queryFn: () => apiClient.addonIngredients(selectedAddonId),
    enabled: activeTab === "addons" && Boolean(selectedAddonId)
  });

  const addonLinksQuery = useQuery({
    queryKey: ["product-addon-links", selectedProductId],
    queryFn: () => apiClient.productAddonLinks(selectedProductId),
    enabled: activeTab === "addons" && Boolean(selectedProductId)
  });

  const ingredients = ingredientsQuery.data ?? [];
  const products = productsQuery.data ?? [];
  const addons = addonsQuery.data ?? [];
  const recipeRows = recipeQuery.data ?? [];
  const addonIngredientRows = addonIngredientsQuery.data ?? [];
  const addonLinkRows = addonLinksQuery.data ?? [];

  const ingredientCategories = useMemo(() => Array.from(new Set(ingredients.map((ingredient) => ingredient.category))).sort(), [ingredients]);

  const filteredIngredients = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return ingredients.filter((ingredient) => {
      const matchesQuery = normalized
        ? `${ingredient.name} ${ingredient.sku} ${ingredient.category} ${ingredient.supplier ?? ""}`.toLowerCase().includes(normalized)
        : true;
      const matchesCategory = categoryFilter === "all" ? true : ingredient.category === categoryFilter;
      const status = !ingredient.isActive ? "inactive" : ingredient.quantityOnHand <= 0 ? "out" : ingredient.quantityOnHand <= ingredient.lowStockThreshold ? "low" : "in";
      const matchesStatus = statusFilter === "all" ? true : status === statusFilter;

      return matchesQuery && matchesCategory && matchesStatus;
    });
  }, [categoryFilter, ingredients, query, statusFilter]);

  useEffect(() => {
    setIngredientPage(1);
  }, [categoryFilter, query, statusFilter]);

  useEffect(() => {
    if (activeTab !== "movement") {
      setMovementPage(1);
    }
  }, [activeTab]);

  const lowStockIngredients = ingredients.filter(
    (ingredient) => ingredient.isActive && ingredient.quantityOnHand <= ingredient.lowStockThreshold
  );
  const outOfStockIngredients = ingredients.filter((ingredient) => ingredient.isActive && ingredient.quantityOnHand <= 0);
  const healthyIngredients = ingredients.filter((ingredient) => ingredient.isActive && ingredient.quantityOnHand > ingredient.lowStockThreshold);
  const totalIngredientUnits = ingredients.reduce((sum, ingredient) => sum + ingredient.quantityOnHand, 0);
  const totalInventoryValue = ingredients.reduce((sum, ingredient) => sum + ingredient.quantityOnHand * ingredient.costPerUnit, 0);
  const productsWithRecipes = products.filter((product) => product.hasRecipe).length;
  const pagedIngredients = filteredIngredients.slice((ingredientPage - 1) * pageSize, ingredientPage * pageSize);
  const ingredientTotalPages = Math.ceil(filteredIngredients.length / pageSize);
  const movementRows = movementsQuery.data ?? [];
  const pagedMovements = movementRows.slice((movementPage - 1) * pageSize, movementPage * pageSize);
  const movementTotalPages = Math.ceil(movementRows.length / pageSize);
  const inventoryByCategory = ingredientCategories
    .map((category) => {
      const categoryItems = filteredIngredients.filter((ingredient) => ingredient.category === category);
      return {
        category,
        totalValue: categoryItems.reduce((sum, ingredient) => sum + ingredient.quantityOnHand * ingredient.costPerUnit, 0),
        count: categoryItems.length
      };
    })
    .filter((row) => row.count > 0)
    .sort((left, right) => right.totalValue - left.totalValue);

  const invalidateInventory = () => {
    void queryClient.invalidateQueries({ queryKey: ["ingredients"] });
    void queryClient.invalidateQueries({ queryKey: ["ingredient-adjustments"] });
    void queryClient.invalidateQueries({ queryKey: ["product-ingredients"] });
    void queryClient.invalidateQueries({ queryKey: ["product-addons"] });
    void queryClient.invalidateQueries({ queryKey: ["addon-ingredients"] });
    void queryClient.invalidateQueries({ queryKey: ["product-addon-links"] });
    void queryClient.invalidateQueries({ queryKey: ["products"] });
    void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };

  const saveIngredientMutation = useMutation({
    mutationFn: (values: IngredientFormValues) => apiClient.saveIngredient(values),
    onSuccess: () => {
      toast.success("Ingredient saved.");
      setIngredientEditorOpen(false);
      setIngredientForm(emptyIngredient);
      invalidateInventory();
    },
    onError: (error) => toast.error(error.message)
  });

  const toggleIngredientMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => apiClient.toggleIngredient(id, isActive),
    onSuccess: () => {
      toast.success("Ingredient status updated.");
      invalidateInventory();
    },
    onError: (error) => toast.error(error.message)
  });

  const adjustIngredientMutation = useMutation({
    mutationFn: () =>
      apiClient.adjustIngredient({
        ingredientId: movementForm.ingredientId,
        quantityDelta:
          movementForm.adjustmentType === "stock_out" || movementForm.adjustmentType === "waste"
            ? movementForm.quantity * -1
            : movementForm.quantity,
        reason: movementForm.reason,
        adjustmentType: movementForm.adjustmentType
      }),
    onSuccess: () => {
      toast.success("Ingredient movement saved.");
      setMovementForm({ ingredientId: "", adjustmentType: "stock_in", quantity: 1, reason: "" });
      invalidateInventory();
    },
    onError: (error) => toast.error(error.message)
  });

  const saveRecipeMutation = useMutation({
    mutationFn: () =>
      apiClient.saveProductIngredient({
        productId: selectedProductId,
        ingredientId: selectedRecipeIngredientId,
        quantityRequired: recipeQuantity
      }),
    onSuccess: () => {
      toast.success("Recipe ingredient saved.");
      setSelectedRecipeIngredientId("");
      setRecipeQuantity(1);
      invalidateInventory();
    },
    onError: (error) => toast.error(error.message)
  });

  const deleteRecipeMutation = useMutation({
    mutationFn: (id: string) => apiClient.deleteProductIngredient(id),
    onSuccess: () => {
      toast.success("Recipe ingredient removed.");
      invalidateInventory();
    },
    onError: (error) => toast.error(error.message)
  });

  const saveAddonMutation = useMutation({
    mutationFn: (values: ProductAddonFormValues) => apiClient.saveAddon(values),
    onSuccess: () => {
      toast.success("Add-on saved.");
      setAddonEditorOpen(false);
      setAddonForm(emptyAddon);
      invalidateInventory();
    },
    onError: (error) => toast.error(error.message)
  });

  const toggleAddonMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => apiClient.toggleAddon(id, isActive),
    onSuccess: () => {
      toast.success("Add-on status updated.");
      invalidateInventory();
    },
    onError: (error) => toast.error(error.message)
  });

  const saveAddonIngredientMutation = useMutation({
    mutationFn: () =>
      apiClient.saveAddonIngredient({
        addonId: selectedAddonId,
        ingredientId: selectedAddonIngredientId,
        quantityRequired: addonIngredientQuantity
      }),
    onSuccess: () => {
      toast.success("Add-on ingredient saved.");
      setSelectedAddonIngredientId("");
      setAddonIngredientQuantity(1);
      invalidateInventory();
    },
    onError: (error) => toast.error(error.message)
  });

  const deleteAddonIngredientMutation = useMutation({
    mutationFn: (id: string) => apiClient.deleteAddonIngredient(id),
    onSuccess: () => {
      toast.success("Add-on ingredient removed.");
      invalidateInventory();
    },
    onError: (error) => toast.error(error.message)
  });

  const saveProductAddonLinkMutation = useMutation({
    mutationFn: () => apiClient.saveProductAddonLink({ productId: selectedProductId, addonId: linkAddonId }),
    onSuccess: () => {
      toast.success("Add-on linked to product.");
      setLinkAddonId("");
      invalidateInventory();
    },
    onError: (error) => toast.error(error.message)
  });

  const deleteProductAddonLinkMutation = useMutation({
    mutationFn: (id: string) => apiClient.deleteProductAddonLink(id),
    onSuccess: () => {
      toast.success("Add-on link removed.");
      invalidateInventory();
    },
    onError: (error) => toast.error(error.message)
  });

  const tabs: Array<{ value: InventoryTab; label: string }> = [
    { value: "ingredients", label: "Ingredients" },
    { value: "movement", label: "Stock Movement" },
    { value: "recipes", label: "Recipes" },
    { value: "addons", label: "Add-ons" }
  ];

  return (
    <div className="space-y-6">
      <section>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <h1 className="font-display text-3xl text-ink">Ingredient Inventory</h1>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            <Card className="border-line bg-panel px-4 py-3">
              <div className="text-sm text-ink-soft">Tracked ingredients</div>
              <div className="mt-2 text-2xl font-semibold text-ink">{ingredients.length}</div>
            </Card>
            <Card className="border-line bg-panel px-4 py-3">
              <div className="text-sm text-ink-soft">Units on hand</div>
              <div className="mt-2 text-2xl font-semibold text-ink">{Math.round(totalIngredientUnits).toLocaleString("en-PH")}</div>
            </Card>
            <Card className="border-line bg-panel px-4 py-3">
              <div className="text-sm text-ink-soft">Low stock ingredients</div>
              <div className="mt-2 text-2xl font-semibold text-crema">{lowStockIngredients.length}</div>
            </Card>
            <Card className="border-line bg-panel px-4 py-3">
              <div className="text-sm text-ink-soft">Products with recipes</div>
              <div className="mt-2 text-2xl font-semibold text-ink">{productsQuery.isLoading ? "--" : productsWithRecipes}</div>
            </Card>
            <Card className="border-line bg-panel px-4 py-3">
              <div className="text-sm text-ink-soft">Estimated value</div>
              <div className="mt-2 text-2xl font-semibold text-ink">{formatReportMoney(totalInventoryValue, settingsQuery.data?.currency)}</div>
            </Card>
          </div>
        </div>
      </section>

      <div className="flex gap-2 overflow-auto rounded-xl border border-line bg-panel p-2 print:hidden">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setActiveTab(tab.value)}
            className={`shrink-0 rounded-2xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab.value ? "bg-crema text-crema-ink" : "text-ink-soft hover:bg-tint"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "ingredients" ? (
        <Card className="border-line bg-panel p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-ink">Raw stock</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-soft">
                Review ingredient health, filter categories, export the current view, and print a report-ready inventory snapshot.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 print:hidden">
              <button
                type="button"
                onClick={() =>
                  downloadInventoryReportCsv({
                    settings: settingsQuery.data,
                    items: filteredIngredients,
                    selectedCategory: categoryFilter,
                    selectedStatus: statusFilter
                  })
                }
                className="inline-flex h-11 items-center justify-center rounded-2xl border border-line bg-tint px-4 text-sm font-semibold text-ink-soft transition hover:bg-tint"
              >
                <Download className="mr-2 h-4 w-4" />
                Download report
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-11 items-center justify-center rounded-2xl border border-crema bg-crema px-4 text-sm font-semibold text-crema-ink transition hover:bg-crema/85"
              >
                <Printer className="mr-2 h-4 w-4" />
                Print report
              </button>
              {canEdit ? (
                <Button
                  type="button"
                  onClick={() => {
                    setIngredientForm(emptyIngredient);
                    setIngredientEditorOpen(true);
                  }}
                >
                  <PackagePlus className="mr-2 h-4 w-4" />
                  Add ingredient
                </Button>
              ) : null}
            </div>
          </div>

          <div className="mt-5 grid gap-3 lg:grid-cols-[minmax(0,1fr)_200px_200px] print:hidden">
            <div className="field-bare flex h-12 w-full items-center gap-3 rounded-2xl border border-line bg-well px-4">
              <Search className="h-4 w-4 text-ink-mute" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search name, SKU, supplier"
                className="w-full border-0 bg-transparent p-0 text-sm outline-none"
              />
              {query ? (
                <button type="button" onClick={() => setQuery("")} className="rounded-full p-1 text-ink-mute hover:bg-tint">
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="h-11 w-full rounded-2xl px-3">
              <option value="all">All categories</option>
              {ingredientCategories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-11 w-full rounded-2xl px-3">
              <option value="all">All statuses</option>
              <option value="in">In stock</option>
              <option value="low">Low stock</option>
              <option value="out">Out of stock</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="mt-5 grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
            <div className="rounded-xl border border-line bg-well p-4">
              <h3 className="text-lg font-semibold text-ink">Inventory health</h3>
              <div className="mt-4 space-y-4">
                {[
                  { label: "In stock", count: healthyIngredients.length, tone: "bg-ok" },
                  { label: "Low stock", count: lowStockIngredients.length, tone: "bg-crema" },
                  { label: "Out of stock", count: outOfStockIngredients.length, tone: "bg-danger" }
                ].map((status) => (
                  <div key={status.label} className="space-y-2">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-medium text-ink">{status.label}</span>
                      <span className="text-ink-soft">{status.count} items</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-panel">
                      <div
                        className={`h-full rounded-full ${status.tone}`}
                        style={{ width: `${ingredients.length === 0 ? 0 : Math.max((status.count / ingredients.length) * 100, status.count > 0 ? 10 : 0)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-line bg-well p-4">
              <h3 className="text-lg font-semibold text-ink">Inventory by category</h3>
              <div className="mt-4 space-y-4">
                {inventoryByCategory.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-line-strong bg-panel p-4 text-sm text-ink-soft">
                    Category totals will appear once ingredients are available for the current filters.
                  </div>
                ) : (
                  inventoryByCategory.map((category) => {
                    const maxValue = Math.max(...inventoryByCategory.map((item) => item.totalValue), 0);
                    return (
                      <div key={category.category} className="space-y-2">
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="font-medium text-ink">{category.category}</span>
                          <span className="text-ink-soft">
                            {formatReportMoney(category.totalValue, settingsQuery.data?.currency)} / {category.count} items
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-panel">
                          <div className="h-full rounded-full bg-crema" style={{ width: `${maxValue === 0 ? 0 : Math.max((category.totalValue / maxValue) * 100, 10)}%` }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-3">
            {ingredientsQuery.isLoading
              ? Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="rounded-xl border border-line bg-well p-4">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="mt-3 h-4 w-40" />
                    <Skeleton className="mt-4 h-10 w-full" />
                  </div>
                ))
              : null}
            {ingredientsQuery.isError ? (
              <PageErrorState
                title="Inventory unavailable"
                message={ingredientsQuery.error.message}
                onRetry={() => void ingredientsQuery.refetch()}
              />
            ) : null}
            {filteredIngredients.length === 0 && !ingredientsQuery.isLoading && !ingredientsQuery.isError ? (
              <PageEmptyState
                title="No ingredients found"
                description="No ingredients match the current search and filters."
              />
            ) : null}
            {pagedIngredients.map((ingredient) => {
              const status = !ingredient.isActive ? "Inactive" : ingredient.quantityOnHand <= ingredient.lowStockThreshold ? "Low stock" : "Healthy";

              return (
                <div key={ingredient.id} className="rounded-xl border border-line bg-well p-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <div className="font-semibold text-ink">{ingredient.name}</div>
                      <div className="mt-1 text-sm text-ink-soft">
                        {ingredient.category} / {ingredient.sku}
                        {ingredient.supplier ? ` / ${ingredient.supplier}` : ""}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="rounded-full border border-line bg-panel px-3 py-1 font-medium text-ink-soft">
                        {ingredient.quantityOnHand} {ingredient.unit}
                      </span>
                      <span className="rounded-full bg-tint px-3 py-1 font-medium text-crema">
                        Threshold {ingredient.lowStockThreshold}
                      </span>
                      <span className={`rounded-full px-3 py-1 font-semibold ${status === "Low stock" ? "bg-danger-soft text-danger" : "bg-panel text-ink-soft"}`}>
                        {status}
                      </span>
                    </div>
                  </div>
                  {canEdit ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        className="border border-line bg-panel"
                        onClick={() => {
                          setIngredientForm({
                            id: ingredient.id,
                            sku: ingredient.sku,
                            name: ingredient.name,
                            category: ingredient.category,
                            unit: ingredient.unit,
                            quantityOnHand: ingredient.quantityOnHand,
                            lowStockThreshold: ingredient.lowStockThreshold,
                            costPerUnit: ingredient.costPerUnit,
                            supplier: ingredient.supplier ?? "",
                            isActive: ingredient.isActive
                          });
                          setIngredientEditorOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        className="border border-line bg-panel"
                        onClick={() => toggleIngredientMutation.mutate({ id: ingredient.id, isActive: !ingredient.isActive })}
                      >
                        {ingredient.isActive ? "Archive" : "Restore"}
                      </Button>
                    </div>
                  ) : null}
                </div>
              );
            })}

            <PaginationControls
              page={ingredientPage}
              totalPages={ingredientTotalPages}
              label={`${filteredIngredients.length} filtered ingredients`}
              onPageChange={setIngredientPage}
            />
          </div>
          <div className="mt-5 hidden text-center text-sm text-ink-soft print:block">
            Inventory report generated on {formatBusinessDateTime(new Date())}
          </div>
        </Card>
      ) : null}

      {activeTab === "movement" ? (
        <section className="grid gap-6 xl:grid-cols-[420px_1fr]">
          <Card className="border-line bg-panel p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-tint p-3 text-crema">
                <Beaker className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-ink">New movement</h2>
              </div>
            </div>
            <form
              className="mt-6 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();

                if (!movementForm.ingredientId || movementForm.quantity <= 0 || movementForm.reason.trim().length < 3) {
                  toast.error("Choose an ingredient, quantity, and reason.");
                  return;
                }

                adjustIngredientMutation.mutate();
              }}
            >
              <label className="space-y-2">
                <span className="text-sm font-medium text-ink-soft">Ingredient</span>
                <select
                  value={movementForm.ingredientId}
                  onChange={(event) => setMovementForm((state) => ({ ...state, ingredientId: event.target.value }))}
                  className="h-11 w-full rounded-2xl px-3"
                  disabled={!canEdit}
                >
                  <option value="">Choose an ingredient</option>
                  {ingredients.map((ingredient) => (
                    <option key={ingredient.id} value={ingredient.id}>
                      {ingredient.name} ({ingredient.quantityOnHand} {ingredient.unit})
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2">
                  <span className="text-sm font-medium text-ink-soft">Movement type</span>
                  <select
                    value={movementForm.adjustmentType}
                    onChange={(event) => setMovementForm((state) => ({ ...state, adjustmentType: event.target.value as typeof movementForm.adjustmentType }))}
                    className="h-11 w-full rounded-2xl px-3"
                    disabled={!canEdit}
                  >
                    <option value="stock_in">Stock in</option>
                    <option value="stock_out">Stock out</option>
                    <option value="manual">Manual correction</option>
                    <option value="waste">Waste</option>
                  </select>
                </label>
                <label className="space-y-2">
                  <span className="text-sm font-medium text-ink-soft">Quantity</span>
                  <input
                    type="number"
                    step="0.001"
                    value={movementForm.quantity}
                    onChange={(event) => setMovementForm((state) => ({ ...state, quantity: numberValue(event.target.value) }))}
                    className="h-11 w-full rounded-2xl px-3"
                    disabled={!canEdit}
                  />
                </label>
              </div>
              <label className="space-y-2">
                <span className="text-sm font-medium text-ink-soft">Reason</span>
                <textarea
                  value={movementForm.reason}
                  onChange={(event) => setMovementForm((state) => ({ ...state, reason: event.target.value }))}
                  rows={4}
                  className="w-full rounded-2xl px-3 py-2"
                  disabled={!canEdit}
                />
              </label>
              <Button type="submit" disabled={!canEdit || adjustIngredientMutation.isPending}>
                {adjustIngredientMutation.isPending ? "Saving..." : "Save movement"}
              </Button>
            </form>
          </Card>

          <Card className="border-line bg-panel p-5 xl:flex xl:max-h-[720px] xl:flex-col">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-tint p-3 text-crema">
                <History className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-ink">Recent ingredient adjustments</h2>
              </div>
            </div>
            <div className="mt-5 rounded-xl border border-line bg-well p-4 xl:min-h-0 xl:flex-1">
              {movementsQuery.isLoading
                ? Array.from({ length: 4 }).map((_, index) => (
                    <div key={index} className="mb-3 rounded-xl border border-line bg-panel p-4">
                      <Skeleton className="h-5 w-32" />
                      <Skeleton className="mt-3 h-4 w-40" />
                      <Skeleton className="mt-4 h-6 w-full" />
                    </div>
                  ))
                : null}
              {movementsQuery.isError ? (
                <PageErrorState
                  title="Movement history unavailable"
                  message={movementsQuery.error.message}
                  onRetry={() => void movementsQuery.refetch()}
                />
              ) : null}
              {movementRows.length === 0 && !movementsQuery.isLoading && !movementsQuery.isError ? (
                <PageEmptyState
                  title="No stock movement yet"
                  description="The next stock adjustment or ingredient sale deduction will appear here."
                />
              ) : null}
              <div className="space-y-3 xl:max-h-[560px] xl:overflow-y-auto xl:pr-1">
                {pagedMovements.map((movement) => (
                  <div key={movement.id} className="rounded-xl border border-line bg-panel p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <div className="font-semibold text-ink">{movement.ingredientName}</div>
                        <div className="mt-1 text-sm text-ink-soft">
                          {movement.userName} / {formatBusinessDateTime(movement.createdAt)}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="rounded-full bg-tint px-3 py-1 font-medium text-crema">
                          {movement.adjustmentType.replace("_", " ")}
                        </span>
                        <span className={`font-semibold ${movement.quantityDelta > 0 ? "text-ok" : "text-danger"}`}>
                          {movement.quantityDelta > 0 ? "+" : ""}
                          {movement.quantityDelta} {movement.ingredientUnit}
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-soft">
                      <span>
                        {movement.previousQuantity} to {movement.newQuantity}
                      </span>
                      {movement.reason ? <span>{movement.reason}</span> : null}
                      {movement.referenceOrderId ? (
                        <span className="inline-flex items-center gap-1 text-crema">
                          <AlertTriangle className="h-4 w-4" />
                          Linked sale
                        </span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4">
                <PaginationControls
                  page={movementPage}
                  totalPages={movementTotalPages}
                  label={`${movementRows.length} stock movements`}
                  onPageChange={setMovementPage}
                />
              </div>
            </div>
          </Card>
        </section>
      ) : null}

      {activeTab === "recipes" ? (
        <Card className="border-line bg-panel p-5">
          <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
            <div>
              <h2 className="text-xl font-semibold text-ink">Product bill of materials</h2>
              <select
                value={selectedProductId}
                onChange={(event) => setSelectedProductId(event.target.value)}
                className="mt-5 h-11 w-full rounded-2xl px-3"
              >
                <option value="">Choose a product</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name}
                  </option>
                ))}
              </select>
              {selectedProductId && canEdit ? (
                <div className="mt-4 space-y-3 rounded-xl border border-line bg-well p-4">
                  <select
                    value={selectedRecipeIngredientId}
                    onChange={(event) => setSelectedRecipeIngredientId(event.target.value)}
                    className="h-11 w-full rounded-2xl px-3"
                  >
                    <option value="">Ingredient</option>
                    {ingredients.filter((ingredient) => ingredient.isActive).map((ingredient) => (
                      <option key={ingredient.id} value={ingredient.id}>
                        {ingredient.name} ({ingredient.unit})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.001"
                    value={recipeQuantity}
                    onChange={(event) => setRecipeQuantity(numberValue(event.target.value))}
                    className="h-11 w-full rounded-2xl px-3"
                    placeholder="Quantity required"
                  />
                  <Button
                    type="button"
                    disabled={!selectedRecipeIngredientId || recipeQuantity <= 0 || saveRecipeMutation.isPending}
                    onClick={() => saveRecipeMutation.mutate()}
                  >
                    Add ingredient to recipe
                  </Button>
                </div>
              ) : null}
            </div>
            <div className="space-y-3">
              {!selectedProductId ? (
                <div className="rounded-xl border border-dashed border-line-strong bg-well p-6 text-sm text-ink-soft">
                  Select a product to manage its recipe.
                </div>
              ) : recipeRows.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line-strong bg-well p-6 text-sm text-ink-soft">
                  No recipe yet. Add ingredients so sales can deduct stock automatically.
                </div>
              ) : (
                recipeRows.map((row) => (
                  <div key={row.id} className="rounded-xl border border-line bg-well p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <div className="font-semibold text-ink">{row.ingredientName}</div>
                        <div className="mt-1 text-sm text-ink-soft">
                          {row.quantityRequired} {row.ingredientUnit} / cost {formatMoney(row.quantityRequired * row.costPerUnit)}
                        </div>
                      </div>
                      {canEdit ? (
                        <Button type="button" variant="ghost" className="border border-line bg-panel" onClick={() => deleteRecipeMutation.mutate(row.id)}>
                          Remove
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </Card>
      ) : null}

      {activeTab === "addons" ? (
        <Card className="border-line bg-panel p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-ink">Modifiers and ingredient usage</h2>
            </div>
            {canEdit ? (
              <Button
                type="button"
                onClick={() => {
                  setAddonForm(emptyAddon);
                  setAddonEditorOpen(true);
                }}
              >
                <SlidersHorizontal className="mr-2 h-4 w-4" />
                Add add-on
              </Button>
            ) : null}
          </div>

          <div className="mt-5 grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
            <div className="space-y-3">
              {addons.map((addon) => {
                const isSelected = addon.id === selectedAddonId;

                return (
                  <div key={addon.id} className={`rounded-xl border p-4 ${isSelected ? "border-crema bg-panel" : "border-line bg-well"}`}>
                    <button type="button" className="w-full text-left" onClick={() => setSelectedAddonId(addon.id)}>
                      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div>
                          <div className="font-semibold text-ink">{addon.name}</div>
                          <div className="mt-1 text-sm text-ink-soft">
                            {addon.sku} / + {formatMoney(addon.priceDelta)}
                          </div>
                        </div>
                        <span className={`w-fit rounded-full px-3 py-1 text-sm font-semibold ${addon.isActive ? "bg-tint text-crema" : "bg-tint text-ink-soft"}`}>
                          {addon.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </button>
                    {canEdit ? (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          className="border border-line bg-panel"
                          onClick={() => {
                            setAddonForm({
                              id: addon.id,
                              name: addon.name,
                              sku: addon.sku,
                              description: addon.description ?? "",
                              priceDelta: addon.priceDelta,
                              isActive: addon.isActive
                            });
                            setAddonEditorOpen(true);
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className="border border-line bg-panel"
                          onClick={() => toggleAddonMutation.mutate({ id: addon.id, isActive: !addon.isActive })}
                        >
                          {addon.isActive ? "Archive" : "Restore"}
                        </Button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <div className="space-y-4">
              <div className="rounded-xl border border-line bg-well p-4">
                <div className="font-semibold text-ink">Add-on ingredients</div>
                <select value={selectedAddonId} onChange={(event) => setSelectedAddonId(event.target.value)} className="mt-3 h-11 w-full rounded-2xl px-3">
                  <option value="">Choose add-on</option>
                  {addons.map((addon) => (
                    <option key={addon.id} value={addon.id}>
                      {addon.name}
                    </option>
                  ))}
                </select>
                {selectedAddonId && canEdit ? (
                  <div className="mt-3 grid gap-3">
                    <select
                      value={selectedAddonIngredientId}
                      onChange={(event) => setSelectedAddonIngredientId(event.target.value)}
                      className="h-11 w-full rounded-2xl px-3"
                    >
                      <option value="">Ingredient</option>
                      {ingredients.filter((ingredient) => ingredient.isActive).map((ingredient) => (
                        <option key={ingredient.id} value={ingredient.id}>
                          {ingredient.name} ({ingredient.unit})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      step="0.001"
                      value={addonIngredientQuantity}
                      onChange={(event) => setAddonIngredientQuantity(numberValue(event.target.value))}
                      className="h-11 w-full rounded-2xl px-3"
                    />
                    <Button
                      type="button"
                      disabled={!selectedAddonIngredientId || addonIngredientQuantity <= 0 || saveAddonIngredientMutation.isPending}
                      onClick={() => saveAddonIngredientMutation.mutate()}
                    >
                      Add usage
                    </Button>
                  </div>
                ) : null}
                <div className="mt-4 space-y-2">
                  {addonIngredientRows.map((row) => (
                    <div key={row.id} className="rounded-2xl border border-line bg-panel p-3 text-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="font-medium text-ink">{row.ingredientName}</div>
                          <div className="text-ink-soft">
                            {row.quantityRequired} {row.ingredientUnit} / cost {formatMoney(row.quantityRequired * row.costPerUnit)}
                          </div>
                        </div>
                        {canEdit ? (
                          <button type="button" className="font-semibold text-danger" onClick={() => deleteAddonIngredientMutation.mutate(row.id)}>
                            Remove
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-line bg-well p-4">
                <div className="font-semibold text-ink">Link add-ons to products</div>
                <select
                  value={selectedProductId}
                  onChange={(event) => setSelectedProductId(event.target.value)}
                  className="mt-3 h-11 w-full rounded-2xl px-3"
                >
                  <option value="">Choose product</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
                {selectedProductId && canEdit ? (
                  <div className="mt-3 flex gap-2">
                    <select value={linkAddonId} onChange={(event) => setLinkAddonId(event.target.value)} className="h-12 min-w-0 flex-1 rounded-2xl bg-panel px-4">
                      <option value="">Add-on</option>
                      {addons.filter((addon) => addon.isActive).map((addon) => (
                        <option key={addon.id} value={addon.id}>
                          {addon.name}
                        </option>
                      ))}
                    </select>
                    <Button type="button" disabled={!linkAddonId || saveProductAddonLinkMutation.isPending} onClick={() => saveProductAddonLinkMutation.mutate()}>
                      Link
                    </Button>
                  </div>
                ) : null}
                <div className="mt-4 space-y-2">
                  {addonLinkRows.map((link) => (
                    <div key={link.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-panel p-3 text-sm">
                      <span className="font-medium text-ink">{link.addonName}</span>
                      {canEdit ? (
                        <button type="button" className="font-semibold text-danger" onClick={() => deleteProductAddonLinkMutation.mutate(link.id)}>
                          Remove
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Card>
      ) : null}

      {ingredientEditorOpen ? (
        <Modal title="Ingredient" onClose={() => setIngredientEditorOpen(false)}>
          <Card className="max-h-[90vh] w-full max-w-2xl overflow-auto border-line bg-panel p-6 md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-ink">{ingredientForm.id ? "Update ingredient" : "Create ingredient"}</h2>
              </div>
              <button type="button" className="text-sm font-medium text-ink-soft" onClick={() => setIngredientEditorOpen(false)}>
                Close
              </button>
            </div>
            <form
              className="mt-6 grid gap-4 md:grid-cols-2"
              onSubmit={(event) => {
                event.preventDefault();
                saveIngredientMutation.mutate(ingredientForm);
              }}
            >
              {(["name", "sku", "category", "unit", "supplier"] as const).map((field) => (
                <label key={field} className="space-y-2">
                  <span className="text-sm font-medium capitalize text-ink-soft">{field === "sku" ? "SKU" : field}</span>
                  <input
                    value={ingredientForm[field]}
                    onChange={(event) => setIngredientForm((state) => ({ ...state, [field]: event.target.value }))}
                    className="h-11 w-full rounded-2xl px-3"
                    required={field !== "supplier"}
                  />
                </label>
              ))}
              {(["quantityOnHand", "lowStockThreshold", "costPerUnit"] as const).map((field) => (
                <label key={field} className="space-y-2">
                  <span className="text-sm font-medium text-ink-soft">
                    {field === "quantityOnHand" ? "Quantity on hand" : field === "lowStockThreshold" ? "Low-stock threshold" : "Cost per unit"}
                  </span>
                  <input
                    type="number"
                    step="0.001"
                    value={ingredientForm[field]}
                    onChange={(event) => setIngredientForm((state) => ({ ...state, [field]: numberValue(event.target.value) }))}
                    className="h-11 w-full rounded-2xl px-3"
                  />
                </label>
              ))}
              <label className="flex items-center gap-3 md:col-span-2">
                <input
                  type="checkbox"
                  checked={ingredientForm.isActive}
                  onChange={(event) => setIngredientForm((state) => ({ ...state, isActive: event.target.checked }))}
                  className="h-4 w-4 rounded border-line-strong"
                />
                <span className="text-sm text-ink-soft">Ingredient is active</span>
              </label>
              <div className="flex gap-3 md:col-span-2">
                <Button type="submit" disabled={saveIngredientMutation.isPending}>
                  {saveIngredientMutation.isPending ? "Saving..." : "Save ingredient"}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setIngredientEditorOpen(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        </Modal>
      ) : null}

      {addonEditorOpen ? (
        <Modal title="Add-on" onClose={() => setAddonEditorOpen(false)}>
          <Card className="w-full max-w-xl border-line bg-panel p-6 md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-ink">{addonForm.id ? "Update add-on" : "Create add-on"}</h2>
              </div>
              <button type="button" className="text-sm font-medium text-ink-soft" onClick={() => setAddonEditorOpen(false)}>
                Close
              </button>
            </div>
            <form
              className="mt-6 grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                saveAddonMutation.mutate(addonForm);
              }}
            >
              {(["name", "sku", "description"] as const).map((field) => (
                <label key={field} className="space-y-2">
                  <span className="text-sm font-medium capitalize text-ink-soft">{field === "sku" ? "SKU" : field}</span>
                  <input
                    value={addonForm[field]}
                    onChange={(event) => setAddonForm((state) => ({ ...state, [field]: event.target.value }))}
                    className="h-11 w-full rounded-2xl px-3"
                    required={field !== "description"}
                  />
                </label>
              ))}
              <label className="space-y-2">
                <span className="text-sm font-medium text-ink-soft">Price</span>
                <input
                  type="number"
                  step="0.01"
                  value={addonForm.priceDelta}
                  onChange={(event) => setAddonForm((state) => ({ ...state, priceDelta: numberValue(event.target.value) }))}
                  className="h-11 w-full rounded-2xl px-3"
                />
              </label>
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={addonForm.isActive}
                  onChange={(event) => setAddonForm((state) => ({ ...state, isActive: event.target.checked }))}
                  className="h-4 w-4 rounded border-line-strong"
                />
                <span className="text-sm text-ink-soft">Add-on is active</span>
              </label>
              <div className="flex gap-3">
                <Button type="submit" disabled={saveAddonMutation.isPending}>
                  {saveAddonMutation.isPending ? "Saving..." : "Save add-on"}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setAddonEditorOpen(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        </Modal>
      ) : null}
    </div>
  );
}
