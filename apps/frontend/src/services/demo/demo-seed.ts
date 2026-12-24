import type {
  AuthUser,
  CafeSettings,
  CategoryRecord,
  DiscountRecord,
  IngredientAdjustmentRecord,
  IngredientRecord,
  InventoryAdjustmentRecord,
  MenuProduct,
  OrderChannel,
  OrderLineItem,
  OrderListItem,
  PaymentProvider,
  ProductAddonIngredientRecord,
  ProductAddonLinkRecord,
  ProductAddonRecord,
  ProductIngredientRecord
} from "@cafe/shared-types";
import { addDays, businessDateKey, startOfBusinessDay } from "@/lib/business-time";
import { DEFAULT_CAFE_SETTINGS } from "@/lib/cafe-settings";

export type DemoState = {
  seededOn: string;
  settings: CafeSettings;
  users: AuthUser[];
  categories: CategoryRecord[];
  products: MenuProduct[];
  discounts: DiscountRecord[];
  ingredients: IngredientRecord[];
  recipes: ProductIngredientRecord[];
  addons: ProductAddonRecord[];
  addonIngredients: ProductAddonIngredientRecord[];
  addonLinks: ProductAddonLinkRecord[];
  ingredientAdjustments: IngredientAdjustmentRecord[];
  inventoryAdjustments: InventoryAdjustmentRecord[];
  orders: OrderListItem[];
};

const HISTORY_DAYS = 30;

export const demoUsers: AuthUser[] = [
  { id: "demo-admin", name: "Demo Admin", email: "admin@demo.example", role: "admin", isActive: true },
  { id: "demo-manager", name: "Demo Manager", email: "manager@demo.example", role: "manager", isActive: true },
  { id: "demo-cashier", name: "Demo Cashier", email: "cashier@demo.example", role: "cashier", isActive: true }
];

const categories: CategoryRecord[] = [
  { id: "espresso-bar", name: "Espresso Bar", slug: "espresso-bar", sortOrder: 1, isActive: true },
  { id: "signature-cold", name: "Signature Cold", slug: "signature-cold", sortOrder: 2, isActive: true },
  { id: "pastries", name: "Pastries", slug: "pastries", sortOrder: 3, isActive: true },
  { id: "kitchen", name: "Kitchen", slug: "kitchen", sortOrder: 4, isActive: true }
];

// [sku, name, category, price, stock, popularity, description]
const productRows: Array<[string, string, string, number, number, number, string]> = [
  ["COF-ESP-001", "Espresso", "espresso-bar", 120, 60, 6, "Double-shot espresso with a dense crema and dark cocoa finish."],
  ["COF-AMR-002", "Americano", "espresso-bar", 135, 50, 10, "Espresso stretched with hot water for a clean, bold cup."],
  ["COF-LAT-003", "Latte", "espresso-bar", 165, 48, 16, "Silky milk and espresso balanced for all-day cafe service."],
  ["COF-CAP-004", "Cappuccino", "espresso-bar", 170, 42, 9, "Rich espresso with foamed milk and a cloud-soft finish."],
  ["COF-MOC-005", "Mocha", "espresso-bar", 185, 40, 7, "Espresso layered with dark chocolate and steamed milk."],
  ["COF-MAT-006", "Matcha Latte", "signature-cold", 195, 35, 9, "Ceremonial matcha whisked smooth with lightly sweet milk."],
  ["COF-ICE-007", "Iced Coffee", "signature-cold", 150, 52, 14, "Flash-chilled house coffee with bright caramel notes."],
  ["COF-FRP-008", "Chocolate Frappe", "signature-cold", 210, 28, 6, "Blended chocolate frappe finished with whipped cream."],
  ["PAS-CRO-009", "Croissant", "pastries", 110, 24, 11, "Butter-laminated croissant baked crisp for the morning rush."],
  ["PAS-MUF-010", "Blueberry Muffin", "pastries", 125, 9, 7, "Soft vanilla muffin packed with blueberry compote."],
  ["PAS-CAK-011", "Chocolate Cake", "pastries", 175, 18, 4, "Dense chocolate slice with ganache glaze for dessert service."],
  ["KIT-SAN-012", "Club Sandwich", "kitchen", 245, 16, 6, "Triple-layer toasted sandwich with chicken, bacon, and greens."]
];

// [sku, name, category, unit, on hand, low-stock threshold, cost per unit]
const ingredientRows: Array<[string, string, string, string, number, number, number]> = [
  ["ING-COFFEE-BEANS", "Coffee Beans", "Coffee", "g", 4260, 1000, 0.95],
  ["ING-FRESH-MILK", "Fresh Milk", "Dairy", "ml", 8640, 2000, 0.11],
  ["ING-CHOCOLATE-SYRUP", "Chocolate Syrup", "Syrups", "ml", 1870, 500, 0.32],
  ["ING-MATCHA-POWDER", "Matcha Powder", "Tea", "g", 176, 200, 4.2],
  ["ING-SUGAR-SYRUP", "Sugar Syrup", "Syrups", "ml", 2140, 500, 0.08],
  ["ING-ICE", "Ice", "Cold Bar", "g", 9200, 2000, 0.01],
  ["ING-12OZ-CUP", "12oz Cup", "Packaging", "pcs", 412, 100, 4.5],
  ["ING-LID", "Lid", "Packaging", "pcs", 388, 100, 1.5],
  ["ING-CROISSANT-DOUGH", "Croissant Dough", "Pastry Prep", "pcs", 26, 10, 32],
  ["ING-MUFFIN-BATTER", "Muffin Batter", "Pastry Prep", "pcs", 8, 10, 28],
  ["ING-CAKE-SLICE-BASE", "Cake Slice Base", "Pastry Prep", "pcs", 17, 5, 54],
  ["ING-SANDWICH-KIT", "Sandwich Kit", "Kitchen Prep", "pcs", 14, 5, 92]
];

const recipeRows: Record<string, Array<[string, number]>> = {
  "COF-ESP-001": [["ING-COFFEE-BEANS", 18], ["ING-12OZ-CUP", 1]],
  "COF-AMR-002": [["ING-COFFEE-BEANS", 18], ["ING-12OZ-CUP", 1], ["ING-LID", 1]],
  "COF-LAT-003": [["ING-COFFEE-BEANS", 18], ["ING-FRESH-MILK", 180], ["ING-12OZ-CUP", 1], ["ING-LID", 1]],
  "COF-CAP-004": [["ING-COFFEE-BEANS", 18], ["ING-FRESH-MILK", 140], ["ING-12OZ-CUP", 1], ["ING-LID", 1]],
  "COF-MOC-005": [["ING-COFFEE-BEANS", 18], ["ING-FRESH-MILK", 160], ["ING-CHOCOLATE-SYRUP", 30], ["ING-12OZ-CUP", 1], ["ING-LID", 1]],
  "COF-MAT-006": [["ING-MATCHA-POWDER", 8], ["ING-FRESH-MILK", 180], ["ING-SUGAR-SYRUP", 20], ["ING-12OZ-CUP", 1], ["ING-LID", 1]],
  "COF-ICE-007": [["ING-COFFEE-BEANS", 18], ["ING-ICE", 180], ["ING-SUGAR-SYRUP", 20], ["ING-12OZ-CUP", 1], ["ING-LID", 1]],
  "COF-FRP-008": [["ING-CHOCOLATE-SYRUP", 50], ["ING-FRESH-MILK", 120], ["ING-ICE", 220], ["ING-12OZ-CUP", 1], ["ING-LID", 1]],
  "PAS-CRO-009": [["ING-CROISSANT-DOUGH", 1]],
  "PAS-MUF-010": [["ING-MUFFIN-BATTER", 1]],
  "PAS-CAK-011": [["ING-CAKE-SLICE-BASE", 1]],
  "KIT-SAN-012": [["ING-SANDWICH-KIT", 1]]
};

const addonRows: Array<[string, string, string, number, Array<[string, number]>]> = [
  ["ADD-ESP-SHOT", "Extra Espresso Shot", "Adds another espresso pull to the drink.", 25, [["ING-COFFEE-BEANS", 18]]],
  ["ADD-SUGAR", "Extra Sugar Syrup", "Adds a sweeter cafe syrup pour.", 10, [["ING-SUGAR-SYRUP", 20]]],
  ["ADD-MILK", "Extra Milk", "Adds a creamier milk pour.", 15, [["ING-FRESH-MILK", 80]]],
  ["ADD-CHOCO", "Chocolate Drizzle", "Adds chocolate syrup finish.", 20, [["ING-CHOCOLATE-SYRUP", 25]]],
  ["ADD-ICE", "Extra Ice", "Adds more ice for cold drinks.", 5, [["ING-ICE", 100]]],
  ["ADD-CUP", "Extra Cup", "Adds an extra cup and lid.", 10, [["ING-12OZ-CUP", 1], ["ING-LID", 1]]]
];

const addonLinkRows: Record<string, string[]> = {
  "COF-ESP-001": ["ADD-ESP-SHOT", "ADD-SUGAR", "ADD-MILK", "ADD-CUP"],
  "COF-AMR-002": ["ADD-ESP-SHOT", "ADD-SUGAR", "ADD-MILK", "ADD-CUP"],
  "COF-LAT-003": ["ADD-ESP-SHOT", "ADD-SUGAR", "ADD-MILK", "ADD-CUP"],
  "COF-CAP-004": ["ADD-ESP-SHOT", "ADD-SUGAR", "ADD-MILK", "ADD-CUP"],
  "COF-MOC-005": ["ADD-ESP-SHOT", "ADD-MILK", "ADD-CHOCO", "ADD-CUP"],
  "COF-MAT-006": ["ADD-SUGAR", "ADD-MILK", "ADD-ICE", "ADD-CUP"],
  "COF-ICE-007": ["ADD-ESP-SHOT", "ADD-SUGAR", "ADD-MILK", "ADD-ICE"],
  "COF-FRP-008": ["ADD-ESP-SHOT", "ADD-MILK", "ADD-CHOCO", "ADD-ICE"]
};

const discounts: DiscountRecord[] = [
  { id: "COURTESY10", code: "COURTESY10", name: "Manager Courtesy", scope: "manual", valueType: "percent", valueAmount: 10, description: "Manager-approved courtesy discount.", allowedRoles: ["admin", "manager"], isActive: true },
  { id: "PWD20", code: "PWD20", name: "PWD", scope: "pwd", valueType: "percent", valueAmount: 20, description: "Simplified 20% PWD discount.", allowedRoles: ["admin", "manager", "cashier"], isActive: true },
  { id: "SENIOR20", code: "SENIOR20", name: "Senior Citizen", scope: "senior", valueType: "percent", valueAmount: 20, description: "Simplified 20% senior citizen discount.", allowedRoles: ["admin", "manager", "cashier"], isActive: true },
  { id: "WELCOME10", code: "WELCOME10", name: "Welcome Promo", scope: "promo", valueType: "percent", valueAmount: 10, description: "Starter promo for returning guests.", allowedRoles: ["admin", "manager", "cashier"], isActive: true }
];

/** Small deterministic generator, so the sample history is the same for everyone on a given day. */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeighted<T>(random: () => number, entries: Array<[T, number]>): T {
  let roll = random() * entries.reduce((sum, [, weight]) => sum + weight, 0);

  for (const [value, weight] of entries) {
    roll -= weight;
    if (roll <= 0) {
      return value;
    }
  }

  return entries[entries.length - 1][0];
}

const round = (value: number) => Number(value.toFixed(2));

export function formatOrderNumber(dateKey: string, sequence: number) {
  return `ORD-${dateKey.replace(/-/g, "")}-${String(sequence).padStart(3, "0")}`;
}

function buildOrders(now: Date, products: MenuProduct[]): OrderListItem[] {
  const today = businessDateKey(now);
  const orders: OrderListItem[] = [];
  const weightedProducts = products.map((product, index) => [product, productRows[index][5]] as [MenuProduct, number]);

  for (let daysAgo = HISTORY_DAYS - 1; daysAgo >= 0; daysAgo -= 1) {
    const dateKey = addDays(today, -daysAgo);
    const dayStart = startOfBusinessDay(dateKey).getTime();
    const random = createRandom(Number(dateKey.replace(/-/g, "")));
    const weekday = new Date(`${dateKey}T00:00:00Z`).getUTCDay();
    const busy = weekday === 0 || weekday === 6 ? 5 : weekday === 5 ? 3 : 0;
    const count = 10 + busy + Math.floor(random() * 5);
    // Past days trade 7 AM to 9 PM. Today only fills in up to the current time.
    const opens = daysAgo === 0 ? Math.max(dayStart, Math.min(dayStart + 7 * 3_600_000, now.getTime() - 4 * 3_600_000)) : dayStart + 7 * 3_600_000;
    const closes = daysAgo === 0 ? now.getTime() - 60_000 : dayStart + 21 * 3_600_000;
    const times = Array.from({ length: count }, () => opens + random() * Math.max(closes - opens, 0)).sort((left, right) => left - right);

    times.forEach((time, index) => {
      const id = `demo-${dateKey}-${index + 1}`;
      const lineCount = pickWeighted(random, [[1, 5], [2, 4], [3, 2]]);
      const chosen = new Map<string, OrderLineItem>();

      for (let line = 0; line < lineCount; line += 1) {
        const product = pickWeighted(random, weightedProducts);
        const existing = chosen.get(product.id);
        const quantity = (existing?.quantity ?? 0) + pickWeighted(random, [[1, 6], [2, 1]]);
        chosen.set(product.id, {
          id: `${id}-${product.id}`,
          productId: product.id,
          productName: product.name,
          quantity,
          unitPrice: product.price,
          lineTotal: product.price * quantity,
          addons: []
        });
      }

      const items = [...chosen.values()];
      const subtotal = round(items.reduce((sum, item) => sum + item.lineTotal, 0));
      const discount = random() < 0.12 ? pickWeighted(random, discounts.slice(1).map((entry) => [entry, 1] as [DiscountRecord, number])) : null;
      const discountTotal = discount ? round(subtotal * (discount.valueAmount / 100)) : 0;
      const taxTotal = round((subtotal - discountTotal) * 0.12);
      const grandTotal = round(subtotal - discountTotal + taxTotal);
      const paymentMethod = pickWeighted<PaymentProvider>(random, [["cash", 9], ["gcash", 7], ["card", 3], ["maya", 2], ["qr", 1]]);
      const amountPaid = paymentMethod === "cash" ? Math.ceil(grandTotal / 100) * 100 : grandTotal;

      orders.push({
        id,
        orderNumber: formatOrderNumber(dateKey, index + 1),
        queueNumber: `Q${String(index + 1).padStart(3, "0")}`,
        queueDate: dateKey,
        orderType: pickWeighted<OrderChannel>(random, [["dine_in", 5], ["takeout", 4], ["delivery", 1]]),
        paymentMethod,
        cashierName: demoUsers[random() < 0.8 ? 2 : 1].name,
        subtotal,
        discountLabel: discount?.name,
        discountCode: discount?.code,
        discountTotal,
        taxTotal,
        grandTotal,
        amountPaid,
        changeDue: round(amountPaid - grandTotal),
        paymentReference: paymentMethod === "cash" ? undefined : `DEMO-${Math.floor(100000 + random() * 900000)}`,
        createdAt: new Date(time).toISOString(),
        items
      });
    });
  }

  return orders.reverse();
}

export function createDemoState(now = new Date()): DemoState {
  const products: MenuProduct[] = productRows.map(([sku, name, categoryId, price, stockQuantity, , description]) => ({
    id: sku,
    sku,
    name,
    description,
    categoryId,
    category: categories.find((category) => category.id === categoryId)?.name ?? "Uncategorized",
    price,
    stockQuantity,
    lowStockThreshold: 10,
    tags: [],
    isActive: true
  }));
  const ingredients: IngredientRecord[] = ingredientRows.map(([sku, name, category, unit, quantityOnHand, lowStockThreshold, costPerUnit]) => ({
    id: sku,
    sku,
    name,
    category,
    unit,
    quantityOnHand,
    lowStockThreshold,
    costPerUnit,
    isActive: true
  }));
  const ingredientById = new Map(ingredients.map((ingredient) => [ingredient.id, ingredient]));
  const describe = (ingredientId: string) => {
    const ingredient = ingredientById.get(ingredientId)!;
    return { ingredientId, ingredientName: ingredient.name, ingredientUnit: ingredient.unit, costPerUnit: ingredient.costPerUnit };
  };
  const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();
  const movement = (
    ingredientId: string,
    adjustmentType: IngredientAdjustmentRecord["adjustmentType"],
    quantityDelta: number,
    reason: string,
    minutes: number
  ): IngredientAdjustmentRecord => {
    const ingredient = ingredientById.get(ingredientId)!;
    return {
      id: `seed-${ingredientId}-${minutes}`,
      ingredientId,
      ingredientName: ingredient.name,
      ingredientUnit: ingredient.unit,
      userId: "demo-manager",
      userName: "Demo Manager",
      adjustmentType,
      quantityDelta,
      previousQuantity: ingredient.quantityOnHand - quantityDelta,
      newQuantity: ingredient.quantityOnHand,
      reason,
      createdAt: minutesAgo(minutes)
    };
  };

  return {
    seededOn: businessDateKey(now),
    settings: { ...DEFAULT_CAFE_SETTINGS },
    users: demoUsers.map((user) => ({ ...user })),
    categories: categories.map((category) => ({ ...category })),
    products,
    discounts: discounts.map((discount) => ({ ...discount })),
    ingredients,
    recipes: Object.entries(recipeRows).flatMap(([productId, rows]) =>
      rows.map(([ingredientId, quantityRequired]) => ({ id: `${productId}-${ingredientId}`, productId, quantityRequired, ...describe(ingredientId) }))
    ),
    addons: addonRows.map(([sku, name, description, priceDelta]) => ({ id: sku, sku, name, description, priceDelta, isActive: true })),
    addonIngredients: addonRows.flatMap(([addonId, addonName, , , rows]) =>
      rows.map(([ingredientId, quantityRequired]) => ({ id: `${addonId}-${ingredientId}`, addonId, addonName, quantityRequired, ...describe(ingredientId) }))
    ),
    addonLinks: Object.entries(addonLinkRows).flatMap(([productId, addonIds]) =>
      addonIds.map((addonId) => ({
        id: `${productId}-${addonId}`,
        productId,
        productName: products.find((product) => product.id === productId)?.name ?? "",
        addonId,
        addonName: addonRows.find(([sku]) => sku === addonId)?.[1] ?? ""
      }))
    ),
    ingredientAdjustments: [
      movement("ING-FRESH-MILK", "stock_in", 4000, "Morning dairy delivery", 190),
      movement("ING-MUFFIN-BATTER", "waste", -2, "Overproofed batch", 320),
      movement("ING-COFFEE-BEANS", "stock_in", 2000, "Weekly roast delivery", 1500)
    ],
    inventoryAdjustments: [],
    orders: buildOrders(now, products)
  };
}
