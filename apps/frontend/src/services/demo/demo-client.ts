import type { Session } from "@supabase/supabase-js";
import type {
  AuthUser,
  IngredientAdjustmentRecord,
  MenuProduct,
  OrderLineItem,
  OrderListItem,
  PaginatedResponse
} from "@cafe/shared-types";
import { businessDateKey, businessDateTimeToIso } from "@/lib/business-time";
import { getDemoRole } from "@/lib/demo-mode";
import { summarizeOrders } from "@/lib/sales-summary";
import type { LiveApiClient } from "@/services/api-client";
import type { LiveSidebarDataClient } from "@/services/sidebar-data";
import { formatOrderNumber, type DemoState } from "@/services/demo/demo-seed";
import { readDemoState, writeDemoState } from "@/services/demo/demo-store";

const EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const round = (value: number, digits = 2) => Number(value.toFixed(digits));
const newId = () => `demo-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function getDemoUser(): AuthUser {
  const role = getDemoRole() ?? "cashier";
  return { id: `demo-${role}`, name: `Demo ${role[0].toUpperCase()}${role.slice(1)}`, email: `${role}@demo.example`, role, isActive: true };
}

/** Enough of a session for the route guards. It holds no token, so it cannot authorize anything. */
export function getDemoSession(): Session {
  const user = getDemoUser();
  return { access_token: "", refresh_token: "", expires_in: 0, token_type: "bearer", user: { id: user.id, email: user.email } } as Session;
}

function mutate<T>(change: (state: DemoState) => T): T {
  const state = structuredClone(readDemoState());
  const result = change(state);
  writeDemoState(state);
  return result;
}

function required<T>(value: T | undefined, message: string): T {
  if (value === undefined) {
    throw new Error(message);
  }
  return value;
}

function upsert<T extends { id: string }>(list: T[], record: T) {
  const index = list.findIndex((entry) => entry.id === record.id);
  if (index >= 0) {
    list[index] = { ...list[index], ...record };
    return list[index];
  }
  list.push(record);
  return record;
}

function assertUnique<T extends { id: string }>(list: T[], id: string | undefined, matches: (entry: T) => boolean, message: string) {
  if (list.some((entry) => entry.id !== id && matches(entry))) {
    throw new Error(message);
  }
}

const byName = <T extends { name: string }>(left: T, right: T) => left.name.localeCompare(right.name);

function listProducts(state: DemoState, activeOnly?: boolean): MenuProduct[] {
  return state.products
    .filter((product) => !activeOnly || product.isActive)
    .map((product) => ({
      ...product,
      category: state.categories.find((category) => category.id === product.categoryId)?.name ?? "Uncategorized",
      hasRecipe: state.recipes.some((recipe) => recipe.productId === product.id),
      hasAddons: state.addonLinks.some((link) => link.productId === product.id)
    }))
    .sort(byName);
}

function paginate<T>(rows: T[], page = 1, limit = 20): PaginatedResponse<T> {
  const start = (page - 1) * limit;
  return {
    data: rows.slice(start, start + limit),
    meta: { page, limit, total: rows.length, totalPages: Math.ceil(rows.length / limit) }
  };
}

function search<T>(rows: T[], term: string | undefined, text: (row: T) => Array<string | undefined>) {
  const normalized = (term ?? "").trim().toLowerCase();
  return normalized ? rows.filter((row) => text(row).some((value) => value?.toLowerCase().includes(normalized))) : rows;
}

function ordersInRange(state: DemoState, from?: string, to?: string) {
  const start = from ? businessDateTimeToIso(from) : "";
  const end = to ? businessDateTimeToIso(to) : "9999";
  return state.orders.filter((order) => order.createdAt >= start && order.createdAt <= end);
}

function searchOrders(orders: OrderListItem[], term?: string) {
  return search(orders, term, (order) => [
    order.orderNumber,
    order.queueNumber,
    order.paymentReference,
    order.customerEmail,
    order.notes,
    order.paymentMethod
  ]);
}

function moveIngredient(
  state: DemoState,
  ingredientId: string,
  quantityDelta: number,
  adjustmentType: IngredientAdjustmentRecord["adjustmentType"],
  reason?: string,
  referenceOrderId?: string
) {
  const ingredient = required(state.ingredients.find((entry) => entry.id === ingredientId), "Ingredient not found.");
  const previousQuantity = ingredient.quantityOnHand;
  const newQuantity = round(previousQuantity + quantityDelta, 3);

  if (newQuantity < 0) {
    throw new Error(`Insufficient ingredient stock for ${ingredient.name}.`);
  }

  ingredient.quantityOnHand = newQuantity;
  const user = getDemoUser();
  state.ingredientAdjustments.unshift({
    id: newId(),
    ingredientId,
    ingredientName: ingredient.name,
    ingredientUnit: ingredient.unit,
    userId: user.id,
    userName: user.name,
    adjustmentType,
    quantityDelta,
    previousQuantity,
    newQuantity,
    reason,
    referenceOrderId,
    createdAt: new Date().toISOString()
  });
  return newQuantity;
}

function moveProduct(
  state: DemoState,
  productId: string,
  quantityDelta: number,
  adjustmentType: IngredientAdjustmentRecord["adjustmentType"],
  reason?: string,
  referenceOrderId?: string
) {
  const product = required(state.products.find((entry) => entry.id === productId), "Product not found.");
  const previousQuantity = product.stockQuantity;

  if (previousQuantity + quantityDelta < 0) {
    throw new Error(`Insufficient stock for ${product.name}.`);
  }

  product.stockQuantity = previousQuantity + quantityDelta;
  const user = getDemoUser();
  state.inventoryAdjustments.unshift({
    id: newId(),
    productId,
    productName: product.name,
    userId: user.id,
    userName: user.name,
    adjustmentType,
    quantityDelta,
    previousQuantity,
    newQuantity: product.stockQuantity,
    reason,
    referenceOrderId,
    createdAt: new Date().toISOString()
  });
  return product.stockQuantity;
}

/** Mirrors the rules of the create_order RPC: recipe and add-on stock, discounts, tax, tender and queue numbers. */
const createOrder: LiveApiClient["createOrder"] = async (payload) =>
  mutate((state) => {
    const user = getDemoUser();
    const email = payload.customer_email?.trim().toLowerCase();

    if (payload.items.length === 0) {
      throw new Error("At least one line item is required.");
    }
    if (email && !EMAIL_PATTERN.test(email)) {
      throw new Error("Enter a valid customer email address.");
    }

    const id = newId();
    const demand = new Map<string, number>();
    const productDemand = new Map<string, number>();
    const need = (ingredientId: string, quantity: number) => demand.set(ingredientId, round((demand.get(ingredientId) ?? 0) + quantity, 3));

    const items: OrderLineItem[] = payload.items.map((line, index) => {
      const product = required(state.products.find((entry) => entry.id === line.product_id && entry.isActive), "One or more products are unavailable.");
      const recipe = state.recipes.filter((entry) => entry.productId === product.id);

      if (line.quantity <= 0) {
        throw new Error("Each line item quantity must be greater than zero.");
      }

      if (recipe.length === 0) {
        productDemand.set(product.id, (productDemand.get(product.id) ?? 0) + line.quantity);
      }
      recipe.forEach((entry) => need(entry.ingredientId, entry.quantityRequired * line.quantity));

      const lineId = `${id}-${index + 1}`;
      const addons = (line.addons ?? []).map((requested) => {
        const linked = state.addonLinks.some((link) => link.productId === product.id && link.addonId === requested.addon_id);
        const addon = required(
          linked ? state.addons.find((entry) => entry.id === requested.addon_id && entry.isActive) : undefined,
          `One or more add-ons are unavailable for ${product.name}.`
        );
        state.addonIngredients
          .filter((entry) => entry.addonId === addon.id)
          .forEach((entry) => need(entry.ingredientId, entry.quantityRequired * requested.quantity * line.quantity));
        return { id: `${lineId}-${addon.id}`, orderItemId: lineId, addonId: addon.id, addonName: addon.name, priceDelta: addon.priceDelta, quantity: requested.quantity };
      });
      const addonTotal = addons.reduce((sum, addon) => sum + addon.priceDelta * addon.quantity, 0);

      return {
        id: lineId,
        productId: product.id,
        productName: product.name,
        quantity: line.quantity,
        unitPrice: product.price,
        lineTotal: round((product.price + addonTotal) * line.quantity),
        addons
      };
    });

    const subtotal = round(items.reduce((sum, item) => sum + item.lineTotal, 0));
    const discount = payload.discount_id
      ? required(
          state.discounts.find((entry) => entry.id === payload.discount_id && entry.isActive && (!entry.expiresAt || new Date(entry.expiresAt) >= new Date())),
          "Selected discount is unavailable."
        )
      : undefined;

    if (discount && !discount.allowedRoles.includes(user.role)) {
      throw new Error("Your role is not allowed to apply this discount.");
    }
    if (discount?.scope === "manual" && user.role === "cashier") {
      throw new Error("Manual discounts require manager approval.");
    }

    const discountTotal = !discount ? 0 : discount.valueType === "percent" ? round(subtotal * (discount.valueAmount / 100)) : Math.min(subtotal, discount.valueAmount);
    const taxable = Math.max(subtotal - discountTotal, 0);
    const taxTotal = round(taxable * (state.settings.taxRate / 100));
    const grandTotal = round(taxable + taxTotal);
    const reference = payload.payment_reference?.trim() || undefined;
    const isCash = payload.payment_method === "cash";
    const amountPaid = isCash ? round(payload.amount_paid ?? 0) : grandTotal;

    if (isCash && amountPaid < grandTotal) {
      throw new Error("Cash tendered must cover the order total.");
    }
    if (!isCash && state.settings.requirePaymentReference && ["gcash", "qr", "instapay"].includes(payload.payment_method) && !reference) {
      throw new Error("A payment reference is required for the selected payment method.");
    }

    const now = new Date();
    const queueDate = businessDateKey(now);
    const sequence = state.orders.filter((order) => order.queueDate === queueDate).length + 1;
    const orderNumber = formatOrderNumber(queueDate, sequence);
    const queueNumber = `Q${String(sequence).padStart(3, "0")}`;

    // A shortage throws here, before the cloned state is saved, so nothing is half-applied.
    productDemand.forEach((quantity, productId) => moveProduct(state, productId, -quantity, "sale", `Sold via order ${orderNumber}`, id));
    demand.forEach((quantity, ingredientId) => moveIngredient(state, ingredientId, -quantity, "sale", `Used for order ${orderNumber}`, id));

    state.orders.unshift({
      id,
      orderNumber,
      queueNumber,
      queueDate,
      receiptSettings: { ...state.settings },
      orderType: payload.order_type,
      paymentMethod: payload.payment_method,
      cashierName: user.name,
      customerEmail: email || undefined,
      notes: payload.notes?.trim() || undefined,
      subtotal,
      discountLabel: discount?.name,
      discountCode: discount?.code,
      discountTotal,
      taxTotal,
      grandTotal,
      amountPaid,
      changeDue: round(amountPaid - grandTotal),
      paymentReference: reference,
      paymentNotes: payload.payment_notes?.trim() || undefined,
      createdAt: now.toISOString(),
      items
    });

    return { id, orderNumber, queueNumber, grandTotal };
  });

export const demoSidebarDataClient: LiveSidebarDataClient = {
  async getDashboardSummary() {
    const state = readDemoState();
    const today = businessDateKey(new Date());
    const ordersToday = state.orders.filter((order) => businessDateKey(new Date(order.createdAt)) === today);
    const products = listProducts(state, true);
    return {
      revenueToday: round(ordersToday.reduce((sum, order) => sum + order.grandTotal, 0)),
      ordersToday: ordersToday.length,
      activeProducts: products.length,
      lowStockItems: products.filter((product) => product.stockQuantity <= product.lowStockThreshold),
      lowStockIngredients: state.ingredients.filter((ingredient) => ingredient.isActive && ingredient.quantityOnHand <= ingredient.lowStockThreshold),
      recentOrders: state.orders.slice(0, 5)
    };
  },
  async getProductsPage(params = {}) {
    const rows = listProducts(readDemoState(), params.activeOnly);
    return paginate(search(rows, params.search, (row) => [row.name, row.sku, row.description]), params.page, params.limit ?? 12);
  },
  async getInventoryPage(params = {}) {
    const rows = [...readDemoState().ingredients].sort(byName);
    return paginate(search(rows, params.search, (row) => [row.name, row.sku, row.category, row.supplier]), params.page, params.limit);
  },
  async getDiscountsPage(params = {}) {
    const rows = readDemoState().discounts.filter((discount) => !params.activeOnly || discount.isActive).sort(byName);
    return paginate(search(rows, params.search, (row) => [row.code, row.name, row.description]), params.page, params.limit ?? 12);
  },
  async getTeamPage(params = {}) {
    return paginate(search([...readDemoState().users].sort(byName), params.search, (row) => [row.name, row.email, row.role]), params.page, params.limit);
  },
  async getOrdersPage(params = {}) {
    return paginate(searchOrders(readDemoState().orders, params.search), params.page, params.limit);
  },
  async getSalesOrdersPage(params = {}) {
    return paginate(searchOrders(ordersInRange(readDemoState(), params.dateFrom, params.dateTo), params.search), params.page, params.limit);
  },
  async getSalesSummary(range) {
    const state = readDemoState();
    const categories = new Map(listProducts(state).map((product) => [product.id, product.category]));
    return summarizeOrders(ordersInRange(state, range?.from, range?.to), categories);
  },
  async getSettings() {
    return readDemoState().settings;
  }
};

export const demoApiClient: LiveApiClient = {
  createOrder,
  async login() {
    throw new Error("Leave the demo before signing in to a staff account.");
  },
  async logout() {},
  async getProfileForSession() {
    return getDemoUser();
  },
  async getSessionProfile() {
    return { session: getDemoSession(), user: getDemoUser() };
  },
  async products(options = {}) {
    return listProducts(readDemoState(), options.activeOnly);
  },
  async categories(options = {}) {
    return readDemoState()
      .categories.filter((category) => !options.activeOnly || category.isActive)
      .sort((left, right) => left.sortOrder - right.sortOrder || byName(left, right));
  },
  async discounts(options = {}) {
    return readDemoState().discounts.filter((discount) => !options.activeOnly || discount.isActive).sort(byName);
  },
  async saveCategory(values) {
    return mutate((state) => {
      const name = values.name.trim();
      assertUnique(state.categories, values.id, (entry) => entry.name.toLowerCase() === name.toLowerCase(), "A category with this name already exists.");
      return upsert(state.categories, {
        id: values.id ?? newId(),
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        sortOrder: values.sortOrder,
        isActive: values.isActive
      });
    });
  },
  async toggleCategory(id, isActive) {
    mutate((state) => {
      required(state.categories.find((entry) => entry.id === id), "Category not found.").isActive = isActive;
    });
  },
  async saveProduct(values) {
    return mutate((state) => {
      const sku = values.sku.trim().toUpperCase();
      assertUnique(state.products, values.id, (entry) => entry.sku === sku, "A product with this SKU already exists.");
      return upsert(state.products, {
        id: values.id ?? newId(),
        sku,
        name: values.name.trim(),
        description: values.description.trim(),
        categoryId: values.categoryId,
        category: state.categories.find((entry) => entry.id === values.categoryId)?.name ?? "Uncategorized",
        price: values.price,
        stockQuantity: values.stockQuantity,
        lowStockThreshold: values.lowStockThreshold,
        imageUrl: values.imageUrl?.trim() || undefined,
        tags: [],
        isActive: values.isActive
      });
    });
  },
  async toggleProduct(id, isActive) {
    mutate((state) => {
      required(state.products.find((entry) => entry.id === id), "Product not found.").isActive = isActive;
    });
  },
  async saveDiscount(values) {
    return mutate((state) => {
      const code = values.code.trim().toUpperCase();
      assertUnique(state.discounts, values.id, (entry) => entry.code === code, "A discount with this code already exists.");
      return upsert(state.discounts, {
        id: values.id ?? newId(),
        code,
        name: values.name.trim(),
        scope: values.scope,
        valueType: values.valueType,
        valueAmount: values.valueAmount,
        description: values.description.trim(),
        allowedRoles: values.allowedRoles,
        isActive: values.isActive,
        expiresAt: values.expiresAt ? new Date(values.expiresAt).toISOString() : undefined
      });
    });
  },
  async toggleDiscount(id, isActive) {
    mutate((state) => {
      required(state.discounts.find((entry) => entry.id === id), "Discount not found.").isActive = isActive;
    });
  },
  async businessSettings() {
    return readDemoState().settings;
  },
  async saveBusinessSettings(values) {
    return mutate((state) => {
      state.settings = { ...values };
      return state.settings;
    });
  },
  async listOrders(limit = 24) {
    return readDemoState().orders.slice(0, limit);
  },
  async getOrderById(id) {
    return required(readDemoState().orders.find((order) => order.id === id), "This order is not in the demo data. It may have been reset.");
  },
  async listProfiles() {
    return readDemoState().users;
  },
  async updateProfile(id, values) {
    return mutate((state) => {
      const user = required(state.users.find((entry) => entry.id === id), "Staff account not found.");
      return Object.assign(user, values);
    });
  },
  async createUser(payload) {
    return mutate((state) => {
      const email = payload.email.trim().toLowerCase();
      assertUnique(state.users, undefined, (entry) => entry.email === email, "A user with this email already exists.");
      return upsert(state.users, { id: newId(), name: payload.fullName.trim(), email, role: payload.role, isActive: true });
    });
  },
  async sendReceiptEmail(payload) {
    return { success: true, recipientEmail: payload.recipientEmail ?? "", message: "Demo only: no email was sent." };
  },
  async adjustInventory(payload) {
    return mutate((state) => ({
      productId: payload.productId,
      stockQuantity: moveProduct(state, payload.productId, payload.quantityDelta, payload.adjustmentType ?? "manual", payload.reason)
    }));
  },
  async inventoryAdjustments(limit = 50) {
    return readDemoState().inventoryAdjustments.slice(0, limit);
  },
  async ingredients(options = {}) {
    return readDemoState().ingredients.filter((ingredient) => !options.activeOnly || ingredient.isActive).sort(byName);
  },
  async saveIngredient(values) {
    return mutate((state) => {
      const sku = values.sku.trim().toUpperCase();
      assertUnique(state.ingredients, values.id, (entry) => entry.sku === sku, "An ingredient with this SKU already exists.");
      return upsert(state.ingredients, { ...values, id: values.id ?? newId(), sku, name: values.name.trim(), supplier: values.supplier.trim() || undefined });
    });
  },
  async toggleIngredient(id, isActive) {
    mutate((state) => {
      required(state.ingredients.find((entry) => entry.id === id), "Ingredient not found.").isActive = isActive;
    });
  },
  async adjustIngredient(payload) {
    return mutate((state) => ({
      ingredientId: payload.ingredientId,
      quantityOnHand: moveIngredient(state, payload.ingredientId, payload.quantityDelta, payload.adjustmentType ?? "manual", payload.reason)
    }));
  },
  async ingredientAdjustments(limit = 50) {
    return readDemoState().ingredientAdjustments.slice(0, limit);
  },
  async productIngredients(productId) {
    return readDemoState().recipes.filter((recipe) => recipe.productId === productId);
  },
  async saveProductIngredient(values) {
    return mutate((state) => {
      const ingredient = required(state.ingredients.find((entry) => entry.id === values.ingredientId), "Ingredient not found.");
      assertUnique(state.recipes, values.id, (entry) => entry.productId === values.productId && entry.ingredientId === values.ingredientId, "This ingredient is already in the recipe.");
      return upsert(state.recipes, {
        id: values.id ?? newId(),
        productId: values.productId,
        ingredientId: ingredient.id,
        ingredientName: ingredient.name,
        ingredientUnit: ingredient.unit,
        costPerUnit: ingredient.costPerUnit,
        quantityRequired: values.quantityRequired
      });
    });
  },
  async deleteProductIngredient(id) {
    mutate((state) => {
      state.recipes = state.recipes.filter((entry) => entry.id !== id);
    });
  },
  async productAddons(productId) {
    const state = readDemoState();
    const linked = new Set(state.addonLinks.filter((link) => link.productId === productId).map((link) => link.addonId));
    return state.addons.filter((addon) => !productId || (linked.has(addon.id) && addon.isActive)).sort(byName);
  },
  async saveAddon(values) {
    return mutate((state) => {
      const sku = values.sku.trim().toUpperCase();
      assertUnique(state.addons, values.id, (entry) => entry.sku === sku, "An add-on with this SKU already exists.");
      return upsert(state.addons, { ...values, id: values.id ?? newId(), sku, name: values.name.trim() });
    });
  },
  async toggleAddon(id, isActive) {
    mutate((state) => {
      required(state.addons.find((entry) => entry.id === id), "Add-on not found.").isActive = isActive;
    });
  },
  async addonIngredients(addonId) {
    return readDemoState().addonIngredients.filter((entry) => entry.addonId === addonId);
  },
  async saveAddonIngredient(values) {
    return mutate((state) => {
      const ingredient = required(state.ingredients.find((entry) => entry.id === values.ingredientId), "Ingredient not found.");
      assertUnique(state.addonIngredients, values.id, (entry) => entry.addonId === values.addonId && entry.ingredientId === values.ingredientId, "This ingredient is already linked to the add-on.");
      return upsert(state.addonIngredients, {
        id: values.id ?? newId(),
        addonId: values.addonId,
        ingredientId: ingredient.id,
        ingredientName: ingredient.name,
        ingredientUnit: ingredient.unit,
        costPerUnit: ingredient.costPerUnit,
        quantityRequired: values.quantityRequired
      });
    });
  },
  async deleteAddonIngredient(id) {
    mutate((state) => {
      state.addonIngredients = state.addonIngredients.filter((entry) => entry.id !== id);
    });
  },
  async productAddonLinks(productId) {
    return readDemoState().addonLinks.filter((link) => !productId || link.productId === productId);
  },
  async saveProductAddonLink(values) {
    return mutate((state) => {
      assertUnique(state.addonLinks, values.id, (entry) => entry.productId === values.productId && entry.addonId === values.addonId, "This add-on is already linked to the product.");
      return upsert(state.addonLinks, {
        id: values.id ?? newId(),
        productId: values.productId,
        productName: state.products.find((entry) => entry.id === values.productId)?.name ?? "Product",
        addonId: values.addonId,
        addonName: state.addons.find((entry) => entry.id === values.addonId)?.name ?? "Add-on"
      });
    });
  },
  async deleteProductAddonLink(id) {
    mutate((state) => {
      state.addonLinks = state.addonLinks.filter((entry) => entry.id !== id);
    });
  },
  async dashboardSummary() {
    return demoSidebarDataClient.getDashboardSummary();
  },
  async salesSummary(range) {
    return demoSidebarDataClient.getSalesSummary(range);
  }
};
