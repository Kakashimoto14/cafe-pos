# Cozy Cafe POS System

![Cozy Cafe POS Logo](apps/frontend/public/cozy-cafe-pos-logo.png)

**Live:** https://cozy-cafe-pos.vercel.app | **Demo, no account needed:** https://cozy-cafe-pos.vercel.app/demo

### Demo mode

The front page and `/demo` open a sample store as a cashier, manager or admin (`/demo?role=cashier`). In demo mode every data call goes to an in-browser client in `apps/frontend/src/services/demo`, seeded with sample orders and saved in `localStorage`. It applies the same stock, discount, tax and payment rules as the `create_order` RPC and never calls Supabase, so visitors cannot read or change store data. Reset restores the starting data, and a new day reseeds it.

Business dates (today's revenue, report ranges, daily totals) follow Manila time in every browser.

## 1. Title Page / Project Title

**Cozy Cafe POS System: A Supabase-Backed Point-of-Sale and Cafe Operations Management Platform**

| Item | Details |
| --- | --- |
| System name | Cozy Cafe POS |
| Short description | A web-based cafe point-of-sale system for order processing, catalog management, inventory-linked recipes, receipt handling, reporting, and staff access control |
| Project type | Point-of-Sale System |
| Intended users | Admin, Manager, Cashier |
| Repository workspace name | `cafe` |
| Root package name | `cafe-pos` |
| Primary active runtime | React frontend with Supabase-backed authentication, database access, RPC functions, and Edge Functions |
| Secondary code paths present in the repository | Laravel scaffold in `apps/backend` and a richer reference backup in `apps/backend-scaffold-backup` |
| Developer / contributor information | Not explicitly shown in the repository. |

## 2. Abstract

Cozy Cafe POS is a web-based point-of-sale system developed to support the operational workflow of a cafe environment. Based on the active implementation in this repository, the system provides authenticated staff access, product and category management, POS order processing, discount application, payment capture, printable and emailable receipts, sales reporting, ingredient inventory monitoring, recipe and add-on management, team account administration, and configurable business settings. The current production-facing logic is implemented through a React and TypeScript frontend that communicates directly with Supabase Auth, Supabase Postgres, SQL RPC functions, and Supabase Edge Functions. For cafe operations, the system offers a centralized digital workspace that improves transaction speed, record consistency, receipt handling, stock visibility, and management reporting compared with fragmented or manual processes.

## 3. Introduction

Point-of-sale systems are essential in modern food-service operations because they centralize transaction handling, product records, payment capture, and operational reporting. In a cafe environment, a POS platform is especially important because staff must process orders quickly, keep product information current, monitor stock levels, issue receipts, and review sales performance without interrupting customer service.

The repository shows that Cozy Cafe POS was designed to reduce dependence on manual recordkeeping and disconnected workflows. The implemented application focuses on practical cafe operations: authenticated login, product and category maintenance, cashier-facing order entry, checkout computation, receipt generation, sales monitoring, inventory-linked recipes, add-ons, and staff administration. Where functions are not proven by the active codebase, they are not treated as current features in this manuscript.

## 4. Background of the Study / Project Background

Manual or partially digital cafe operations often suffer from repeated issues:

- Slow order taking and checkout when staff depend on handwritten lists or separate calculators
- Inconsistent transaction recording and delayed daily sales consolidation
- Difficulty tracking which products are active, in stock, or ready for sale
- Limited visibility into ingredient consumption when menu items depend on recipes and modifiers
- Delayed receipt preparation and weak historical retrieval of completed orders
- Difficulty controlling staff access to administrative functions

A digital POS system addresses these issues by centralizing ordering, catalog control, payment recording, inventory-linked deduction, receipt generation, and reporting in one application. The repository demonstrates that Cozy Cafe POS attempts this through a browser-based interface backed by Supabase authentication, database logic, and server-side receipt and user-management functions.

## 5. Objectives of the System

### General Objective

To provide a centralized cafe point-of-sale system that improves transaction processing, operational recordkeeping, stock visibility, receipt handling, and sales monitoring for authenticated cafe staff.

### Specific Objectives

Based on the verified repository implementation, the system aims to:

1. Authenticate users through role-based staff accounts.
2. Manage products and categories used by the cashier terminal.
3. Process dine-in, takeout, and delivery orders from a POS interface.
4. Compute subtotals, discounts, taxes, totals, tendered cash, and change.
5. Support cash and manually captured digital payment references.
6. Generate receipt pages for printing and email delivery.
7. Store completed sales transactions and order line items.
8. Manage ingredient inventory, ingredient adjustments, recipes, add-ons, and product-to-add-on links.
9. Manage staff profiles, roles, and account activation status.
10. Provide dashboard summaries and date-filtered sales reports.
11. Store reusable business, receipt, branding, and POS configuration settings.

## 6. Scope and Limitations

### Scope

The active repository implementation covers the following:

- Supabase Auth email/password sign-in
- Role-aware navigation for `admin`, `manager`, and `cashier`
- Dashboard metrics for daily revenue, orders, active products, and low-stock monitoring
- POS ordering with product search, category filtering, add-ons, discounts, and payment selection
- Product and category maintenance
- Order history with printable receipt access
- Sales reporting with date filtering, payment breakdown, category mix, CSV export, and print output
- Ingredient inventory management, stock movement logging, recipes, add-on definitions, and add-on ingredient usage
- Staff account creation through an Edge Function and profile role/status updates
- Business and receipt settings storage with live receipt preview

### Limitations

- The active POS workflow is Supabase-based. The Laravel backend in `apps/backend` is scaffold-level and is not the primary live API used by the current frontend.
- `apps/backend-scaffold-backup` contains richer backend design patterns, but it is a backup/reference path rather than the active runtime.
- Digital payment methods such as `gcash`, `qr`, `instapay`, `maya`, and `card` are currently manual capture flows. Real payment gateway integration is not explicitly shown in the repository.
- Offline mode is not implemented.
- Receipt printer hardware integration is not explicitly shown in the repository.
- Barcode scanner support is not explicitly shown in the repository.
- Customer loyalty, supplier purchasing, shift management, and audit logs are not explicitly shown in the repository as implemented modules.
- Frontend automated tests cover the demo store rules, demo isolation, business dates and sales totals. The screens have no automated tests.
- The `Settings` page is limited to managers and admins in the router, but the `business_settings` table policies still allow any authenticated user to update settings. This is a real hardening gap visible in the repository.
- The repository contains planning documents for a broader Laravel-centric architecture and `/api/v1` REST contract, but those documents exceed the active implementation in several areas.

## 7. Significance of the System

| Stakeholder | Significance |
| --- | --- |
| Cafe owners / administrators | The system centralizes transactions, products, discounts, staff access, and store settings in one operational workspace. |
| Managers | The system supports oversight through sales summaries, low-stock monitoring, discount control, inventory adjustment history, and product maintenance. |
| Cashiers / staff | The system simplifies order taking, item lookup, discount application, payment capture, and receipt handling during service. |
| Customers | Faster checkout, clearer receipts, and the option to send receipts by email improve customer-facing service quality. |
| Future developers | The repository provides a typed frontend, shared domain types, SQL-backed business logic, and a clear separation between client state, data access, and rendering concerns. |
| School evaluators / defense panel | The project offers a concrete example of a browser-based POS system with role-aware access, transactional logic, inventory linkage, reporting, and deployment-oriented documentation. |

## 8. System Overview

The current system is a monorepo whose active application runtime is the React frontend in `apps/frontend`. The frontend is responsible for page routing, form interaction, state handling, report rendering, and receipt presentation. It authenticates users through Supabase Auth, reads and writes business data from Supabase Postgres, invokes SQL RPC functions for transactional operations, and calls Supabase Edge Functions for privileged actions such as account creation and receipt email delivery.

Operationally, the system works as follows:

- A staff member logs in through Supabase Auth.
- The application restores the session and loads the matching `profiles` row to determine role and activity status.
- Cashiers process orders on the POS page by selecting products, optional add-ons, discounts, payment method, and customer email.
- Order completion invokes the `create_order` RPC, which creates the order, stores line items and add-ons, generates a queue number, snapshots receipt settings, and deducts either product stock or ingredient stock depending on recipe linkage.
- Admin and manager users maintain products, categories, discounts, ingredients, recipes, add-ons, and business settings.
- Sales and dashboard modules read summarized and paginated transaction data from Supabase.
- Receipt printing happens in a dedicated route, while receipt emailing uses a JWT-protected Edge Function that renders the receipt server-side and sends it through SMTP.

The repository also contains a Laravel 12 scaffold and Docker/Nginx infrastructure. Those files indicate broader architectural experimentation, but the active POS workflow described above is the verified source of truth.

## 9. Technology Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Frontend framework | React 19 | Primary user interface |
| Language | TypeScript | Typed frontend development and shared domain contracts |
| Build tool | Vite 6 | Frontend development server and production build |
| Routing | React Router 7 | Page routing, guards, and route-level lazy loading |
| Client-side state | Zustand | Low-latency POS cart and session-adjacent UI state |
| Server-state / caching | TanStack React Query | Query caching, pagination, retries, and invalidation |
| Forms | React Hook Form | Form handling for login and CRUD dialogs |
| Validation | Zod and `@hookform/resolvers` | Input validation and typed schemas |
| UI / icons / motion | Tailwind CSS 3, Lucide React, Framer Motion, Sonner | Styling, icons, motion, and toast notifications |
| Utility UI primitives | `clsx`, `tailwind-merge`, `class-variance-authority`, `@radix-ui/react-dialog` | Class composition and dialog primitives |
| Database / backend service | Supabase Postgres | Primary operational data store |
| Authentication provider | Supabase Auth | Staff login and session handling |
| Client library | `@supabase/supabase-js` | Browser access to Auth, Postgres, RPC, and Edge Functions |
| Server-side privileged functions | Supabase Edge Functions | `create-user` and `send-receipt-email` |
| Email transport | Nodemailer inside Deno Edge Function | SMTP-based receipt email delivery |
| Shared packages | `@cafe/shared-types`, `@cafe/ui-kit` | Shared type definitions and design tokens |
| Optional secondary backend scaffold | Laravel 12, PHP 8.2+ | Scaffold/reference backend path present in repository |
| Optional local infrastructure | Docker Compose, Nginx, Postgres, Redis | Local multi-service stack present in repository |
| Frontend deployment config | Vercel (`vercel.json`) | Frontend build and SPA rewrite configuration |
| Testing tools present | Vitest, PHPUnit | Frontend and PHP test tooling present, though coverage is limited |

## 10. Object-Oriented Programming Concepts

The active implementation is primarily a React and TypeScript application, so its design reflects modular and component-based architecture more than classical class-heavy object-oriented programming. Even so, several OOP-related concepts are visible:

| Concept | Repository Evidence | Notes |
| --- | --- | --- |
| Encapsulation | `apiClient`, `sidebarDataClient`, `usePosStore`, `useAuthStore` | Business operations and state transitions are grouped behind focused modules rather than scattered across pages. |
| Abstraction | `apiClient.createOrder`, `apiClient.adjustInventory`, `apiClient.adjustIngredient`, `apiClient.saveBusinessSettings` | Pages call high-level functions without owning the underlying Supabase query details. |
| Modularity | `pages`, `components`, `layouts`, `stores`, `lib`, `services`, shared packages | Each folder has a clear responsibility in the active frontend. |
| Reusability | `ReceiptDocument`, `ProductImage`, `BrandLogo`, `PageErrorState`, `PaginationControls` | Reusable UI components support multiple screens and print/report flows. |
| Separation of concerns | `router`, `stores`, `services`, `lib`, `components` | Routing, presentation, local state, and database access are separated. |
| Object-like domain models | `MenuProduct`, `OrderListItem`, `DiscountRecord`, `IngredientRecord`, `CafeSettings`, `AuthUser` | Shared typed records represent business entities consistently across modules. |

Examples from the active codebase include:

- Product objects represented by `MenuProduct`
- Cart and payment objects in `usePosStore`
- Order and order-item objects represented by `OrderListItem` and `OrderLineItem`
- User/profile objects represented by `AuthUser`
- Receipt configuration objects represented by `CafeSettings`

The repository also includes a more explicitly OOP-oriented backup backend under `apps/backend-scaffold-backup`. That backup path contains classes and interfaces such as `OrderService`, `PaymentManager`, `AbstractPaymentMethod`, `CashPaymentMethod`, `GCashPaymentMethod`, `MayaPaymentMethod`, `CardPaymentMethod`, `PaymentMethodInterface`, `OrderRepositoryInterface`, and the `Money` value object. These files demonstrate classical OOP patterns, but they are not the active runtime used by the current frontend.

## 11. API Documentation

### Active Application Data Access

The active frontend does not call a custom REST API for core operations. Instead, it uses the Supabase JavaScript client for authentication, table queries, RPC calls, and Edge Function invocations.

| Module | API / Function / Endpoint | Method / Operation | Purpose | Auth Required |
| --- | --- | --- | --- | --- |
| Authentication | `supabase.auth.signInWithPassword` via `apiClient.login` | Auth sign-in | Logs in a staff member | No prior session |
| Authentication | `supabase.auth.getSession` via `apiClient.getSessionProfile` | Session read | Restores the active session on startup | Session-dependent |
| Authentication | `supabase.auth.signOut` via `apiClient.logout` | Auth sign-out | Ends the active session | Yes |
| Profiles | `profiles` via `apiClient.getProfileForSession` | `select` | Loads current staff profile, role, and active status | Yes |
| Profiles | `profiles` via `apiClient.listProfiles` / `sidebarDataClient.getTeamPage` | `select` | Lists staff accounts for Team page | Yes |
| Profiles | `profiles` via `apiClient.updateProfile` | `update` | Updates role, active state, or full name | Yes; RLS limits updates to admin |
| Team management | `create-user` Edge Function via `apiClient.createUser` | Edge Function invoke | Creates a new Auth user and matching profile | Yes; function enforces admin-only |
| Categories | `categories` via `apiClient.categories` | `select` | Loads category records for POS and Products page | Yes |
| Categories | `categories` via `apiClient.saveCategory` | `insert` / `update` | Creates or updates a category | Yes; RLS limits writes to manager/admin |
| Categories | `categories` via `apiClient.toggleCategory` | `update` | Activates or hides categories | Yes; manager/admin |
| Products | `products` via `apiClient.products` / `sidebarDataClient.getProductsPage` | `select` | Loads active or paginated product data | Yes |
| Products | `products` via `apiClient.saveProduct` | `insert` / `update` | Creates or updates a product | Yes; manager/admin |
| Products | `products` via `apiClient.toggleProduct` | `update` | Activates or archives products | Yes; manager/admin |
| Discounts | `discounts` via `apiClient.discounts` / `sidebarDataClient.getDiscountsPage` | `select` | Loads active or paginated discount rules | Yes |
| Discounts | `discounts` via `apiClient.saveDiscount` | `insert` / `update` | Creates or updates a discount rule | Yes; manager/admin |
| Discounts | `discounts` via `apiClient.toggleDiscount` | `update` | Enables or disables a discount | Yes; manager/admin |
| Orders | `create_order` via `apiClient.createOrder` | RPC | Validates checkout, creates order records, generates queue number, stores snapshot, and deducts stock | Yes |
| Orders | `orders` via `apiClient.listOrders`, `apiClient.getOrderById`, `sidebarDataClient.getOrdersPage`, `sidebarDataClient.getSalesOrdersPage` | `select` | Loads recent orders, receipt data, and paginated transactions | Yes |
| Order items | `order_items` and `order_item_addons` inside order queries | `select` | Loads historical line items and add-on snapshots for receipts and reports | Yes |
| Inventory adjustments | `adjust_inventory` via `apiClient.adjustInventory` | RPC | Performs product stock adjustments and logs inventory movements | Yes; function enforces manager/admin |
| Inventory adjustments | `inventory_adjustments` via `apiClient.inventoryAdjustments` | `select` | Reads product stock movement history | Yes; management read policy |
| Ingredients | `ingredients` via `apiClient.ingredients` / `sidebarDataClient.getInventoryPage` | `select` | Loads ingredient inventory and filtered lists | Yes |
| Ingredients | `ingredients` via `apiClient.saveIngredient` | `insert` / `update` | Creates or updates an ingredient record | Yes; manager/admin |
| Ingredients | `ingredients` via `apiClient.toggleIngredient` | `update` | Activates or archives ingredients | Yes; manager/admin |
| Ingredient adjustments | `adjust_ingredient` via `apiClient.adjustIngredient` | RPC | Performs ingredient stock adjustments and logs movement | Yes; function enforces manager/admin |
| Ingredient adjustments | `ingredient_adjustments` via `apiClient.ingredientAdjustments` | `select` | Reads ingredient movement history | Yes; management read policy |
| Recipes | `product_ingredients` via `apiClient.productIngredients` | `select` | Loads recipe ingredients for a product | Yes |
| Recipes | `product_ingredients` via `apiClient.saveProductIngredient` | `insert` / `update` | Adds or updates recipe ingredient usage | Yes; manager/admin |
| Recipes | `product_ingredients` via `apiClient.deleteProductIngredient` | `delete` | Removes a recipe line | Yes; manager/admin |
| Add-ons | `product_addons` via `apiClient.productAddons` | `select` | Loads available modifiers, optionally per product | Yes |
| Add-ons | `product_addons` via `apiClient.saveAddon` | `insert` / `update` | Creates or updates an add-on definition | Yes; manager/admin |
| Add-ons | `product_addons` via `apiClient.toggleAddon` | `update` | Activates or archives an add-on | Yes; manager/admin |
| Add-on ingredient usage | `product_addon_ingredients` via `apiClient.addonIngredients` | `select` | Loads ingredient consumption per add-on | Yes |
| Add-on ingredient usage | `product_addon_ingredients` via `apiClient.saveAddonIngredient` | `insert` / `update` | Adds or updates add-on ingredient usage | Yes; manager/admin |
| Add-on ingredient usage | `product_addon_ingredients` via `apiClient.deleteAddonIngredient` | `delete` | Removes add-on ingredient usage | Yes; manager/admin |
| Product-to-add-on links | `product_addon_links` via `apiClient.productAddonLinks` | `select` | Loads which add-ons belong to a product | Yes |
| Product-to-add-on links | `product_addon_links` via `apiClient.saveProductAddonLink` | `insert` / `update` | Links an add-on to a product | Yes; manager/admin |
| Product-to-add-on links | `product_addon_links` via `apiClient.deleteProductAddonLink` | `delete` | Removes a product-to-add-on link | Yes; manager/admin |
| Dashboard | `sidebarDataClient.getDashboardSummary` | Aggregated reads | Builds revenue, orders, low-stock, and recent-order summary cards | Yes |
| Sales | `sidebarDataClient.getSalesSummary` | Aggregated reads | Computes totals, best sellers, payment breakdown, category mix, and daily sales trend | Yes |
| Settings | `business_settings` via `apiClient.businessSettings`, `apiClient.saveBusinessSettings`, `sidebarDataClient.getSettings` | `select` / `upsert` | Reads and saves store, receipt, tax, and POS preferences | Yes |
| Receipts | `send-receipt-email` Edge Function via `apiClient.sendReceiptEmail` | Edge Function invoke | Sends a rendered receipt to a customer email address | Yes; function enforces active staff role |

### Draft REST Contract Present in the Repository

The file `docs/api/api-contract.md` documents versioned endpoints such as `/api/v1/auth/login`, `/api/v1/products`, and `/api/v1/orders`. However, the active implementation for those routes is Not explicitly shown in the repository. The current live frontend uses Supabase client operations instead of those REST endpoints.

## 12. Database Design / Data Model

### Main Tables and Entities

| Table / Entity | Purpose | Important Fields |
| --- | --- | --- |
| `profiles` | Stores application users and roles linked to Supabase Auth | `id`, `email`, `full_name`, `role`, `is_active`, `created_at`, `updated_at` |
| `categories` | Organizes menu items | `id`, `name`, `slug`, `sort_order`, `is_active` |
| `products` | Stores sellable menu items | `id`, `category_id`, `sku`, `name`, `description`, `image_url`, `price_amount`, `stock_quantity`, `low_stock_threshold`, `is_active` |
| `discounts` | Stores discount rules | `id`, `code`, `name`, `scope`, `value_type`, `value_amount`, `allowed_roles`, `is_active`, `expires_at` |
| `orders` | Stores completed transactions | `id`, `order_number`, `cashier_id`, `order_type`, `payment_method`, `discount_id`, `discount_label`, `payment_reference`, `amount_paid`, `change_due`, `queue_number`, `queue_sequence`, `queue_business_date`, `customer_email`, `receipt_settings_snapshot`, `grand_total`, `created_at` |
| `order_items` | Stores line items for each order | `id`, `order_id`, `product_id`, `product_name`, `quantity`, `unit_price`, `line_total` |
| `order_item_addons` | Stores add-on snapshots applied to order line items | `id`, `order_item_id`, `addon_id`, `addon_name`, `price_delta`, `quantity` |
| `inventory_adjustments` | Stores product-level stock movement records | `id`, `product_id`, `user_id`, `adjustment_type`, `quantity_delta`, `previous_quantity`, `new_quantity`, `reference_order_id`, `reason`, `created_at` |
| `ingredients` | Stores raw ingredient inventory | `id`, `sku`, `name`, `category`, `unit`, `quantity_on_hand`, `low_stock_threshold`, `cost_per_unit`, `supplier`, `is_active` |
| `ingredient_adjustments` | Stores ingredient movement history | `id`, `ingredient_id`, `user_id`, `adjustment_type`, `quantity_delta`, `previous_quantity`, `new_quantity`, `reference_order_id`, `reason`, `created_at` |
| `product_ingredients` | Maps products to recipe ingredients | `id`, `product_id`, `ingredient_id`, `quantity_required` |
| `product_addons` | Stores product modifiers / add-ons | `id`, `name`, `sku`, `description`, `price_delta`, `is_active` |
| `product_addon_ingredients` | Maps add-ons to ingredient usage | `id`, `addon_id`, `ingredient_id`, `quantity_required` |
| `product_addon_links` | Maps products to allowed add-ons | `id`, `product_id`, `addon_id` |
| `business_settings` | Stores store-wide receipt, branding, tax, and POS preferences | `settings_key`, `store_name`, `branch_name`, `contact_number`, `email`, `address`, `logo_url`, `tax_rate`, `currency`, `default_order_type`, `require_payment_reference`, `auto_print_receipt`, `manual_discount_roles`, `compact_mode` |
| `private.order_queue_counters` | Stores the last queue number used per business date | `business_date`, `last_value` |

### Relationship Notes

- `profiles` is linked to `auth.users`.
- `categories` groups `products`.
- `orders` belongs to `profiles` through `cashier_id`.
- `order_items` belongs to both `orders` and `products`.
- `discounts` can be attached to `orders` through `discount_id`.
- `inventory_adjustments` references `products`, `profiles`, and optionally `orders`.
- `ingredient_adjustments` references `ingredients`, `profiles`, and optionally `orders`.
- `product_ingredients` joins `products` and `ingredients`.
- `product_addon_ingredients` joins `product_addons` and `ingredients`.
- `product_addon_links` joins `products` and `product_addons`.
- `order_item_addons` records the add-ons used on each order item.
- `business_settings` is not linked to `orders` by a foreign key. Instead, `orders.receipt_settings_snapshot` stores a JSON snapshot of relevant receipt settings at checkout time.
- A dedicated notifications table is Not explicitly shown in the repository.

## 13. Entity Relationship Diagram

The diagram below uses direct table relationships verified from the SQL migrations. `business_settings` and `private.order_queue_counters` are intentionally omitted from the main ERD because they are configuration/internal support structures rather than standard transactional foreign-key entities.

```mermaid
erDiagram
    PROFILES ||--o{ ORDERS : creates
    CATEGORIES ||--o{ PRODUCTS : groups
    ORDERS ||--o{ ORDER_ITEMS : contains
    PRODUCTS ||--o{ ORDER_ITEMS : referenced_by
    DISCOUNTS ||--o{ ORDERS : applied_to
    PRODUCTS ||--o{ INVENTORY_ADJUSTMENTS : adjusted_in
    PROFILES ||--o{ INVENTORY_ADJUSTMENTS : recorded_by
    ORDERS ||--o{ INVENTORY_ADJUSTMENTS : source_order
    INGREDIENTS ||--o{ INGREDIENT_ADJUSTMENTS : adjusted_in
    PROFILES ||--o{ INGREDIENT_ADJUSTMENTS : recorded_by
    ORDERS ||--o{ INGREDIENT_ADJUSTMENTS : source_order
    PRODUCTS ||--o{ PRODUCT_INGREDIENTS : uses
    INGREDIENTS ||--o{ PRODUCT_INGREDIENTS : required_by
    PRODUCT_ADDONS ||--o{ PRODUCT_ADDON_INGREDIENTS : uses
    INGREDIENTS ||--o{ PRODUCT_ADDON_INGREDIENTS : required_by
    PRODUCTS ||--o{ PRODUCT_ADDON_LINKS : offers
    PRODUCT_ADDONS ||--o{ PRODUCT_ADDON_LINKS : linked_to
    ORDER_ITEMS ||--o{ ORDER_ITEM_ADDONS : includes
    PRODUCT_ADDONS ||--o{ ORDER_ITEM_ADDONS : captured_as
```

This ERD reflects foreign keys present in the migrations. JSON snapshot behavior for receipts and queue counter support tables are documented separately because they do not behave like ordinary entity links.

## 14. System Architecture

The active architecture is a frontend-driven Supabase application. React pages, stores, and services run in the browser. Authentication is delegated to Supabase Auth. Transactional and inventory-sensitive operations are pushed into SQL RPC functions inside Supabase Postgres. Privileged server-side tasks, such as user creation and SMTP receipt delivery, are handled through Supabase Edge Functions with JWT verification enabled.

```mermaid
flowchart TD
    Browser["User Browser"] --> Frontend["React 19 + TypeScript + Vite Frontend"]
    Frontend --> Router["React Router + Route Guards"]
    Frontend --> State["Zustand + React Query"]
    State --> Auth["Supabase Auth"]
    State --> Tables["Supabase Postgres Tables"]
    State --> RPC["Supabase RPC Functions<br/>create_order, adjust_inventory, adjust_ingredient"]
    State --> Edge["Supabase Edge Functions<br/>create-user, send-receipt-email"]
    Edge --> SMTP["SMTP Provider"]
    Scaffold["Laravel 12 Scaffold"] -. present in repository but not active POS runtime .- Frontend
```

Architecturally, this means the live system is not a classic frontend-to-custom-REST-backend deployment. Instead, it is a typed client application backed by Supabase data access, SQL business logic, and small server-side function endpoints for privileged tasks.

## 15. System Flowcharts

### 15.1 Login Flow

The login flow is handled by Supabase Auth and the `profiles` table.

```mermaid
flowchart TD
    A["Open /login"] --> B["Enter email and password"]
    B --> C["apiClient.login()"]
    C --> D["Supabase Auth signInWithPassword"]
    D --> E["Load matching profiles row"]
    E --> F{"Profile active and valid?"}
    F -- "No" --> G["Show login or session error"]
    F -- "Yes" --> H["Store session and user in Zustand"]
    H --> I["Navigate to previous route or /pos"]
```

### 15.2 POS Order Flow

This flow reflects the active `create_order` RPC-backed checkout process.

```mermaid
flowchart TD
    A["Cashier selects products"] --> B["Cart updates in usePosStore"]
    B --> C["Optional add-ons and discount selected"]
    C --> D["Cashier opens checkout"]
    D --> E["Payment method, notes, and optional customer email entered"]
    E --> F{"Cash/reference validation passed?"}
    F -- "No" --> G["Show checkout error"]
    F -- "Yes" --> H["Invoke create_order RPC"]
    H --> I["Create orders, order_items, and order_item_addons"]
    I --> J["Generate queue number and receipt snapshot"]
    J --> K["Deduct product stock or ingredient stock"]
    K --> L["Insert inventory or ingredient adjustment logs"]
    L --> M["Return order number and queue number"]
    M --> N["Open receipt-ready completion state"]
```

Products without recipes deduct `products.stock_quantity`. Products with recipes deduct `ingredients.quantity_on_hand`. Add-ons can also deduct ingredients through `product_addon_ingredients`.

### 15.3 Product Management Flow

```mermaid
flowchart TD
    A["Admin or manager opens Products"] --> B["Load paginated products and categories"]
    B --> C["Open product or category editor"]
    C --> D["Create, update, archive, or restore record"]
    D --> E["Save through apiClient"]
    E --> F["Invalidate React Query caches"]
    F --> G["Refresh product and dashboard data"]
```

### 15.4 Inventory / Ingredient Flow

The repository supports ingredient CRUD, stock movements, product recipes, add-on ingredient usage, and product-to-add-on linking.

```mermaid
flowchart TD
    A["Admin or manager opens Inventory"] --> B["Choose Ingredients, Stock Movement, Recipes, or Add-ons tab"]
    B --> C["Create or update ingredient records"]
    B --> D["Adjust ingredient stock through adjust_ingredient RPC"]
    B --> E["Link ingredients to products through product_ingredients"]
    B --> F["Define add-ons and add-on ingredient usage"]
    E --> G["Orders with recipes deduct ingredient stock"]
    F --> G
    G --> H["Movement history stored in ingredient_adjustments"]
```

### 15.5 Sales Report Flow

```mermaid
flowchart TD
    A["User opens Sales"] --> B["Select date range"]
    B --> C["Load sales summary"]
    B --> D["Load paginated sales transactions"]
    D --> E["Optional search and pagination"]
    C --> F["Render totals, payment mix, category mix, and top items"]
    D --> G["Render transaction table"]
    F --> H["Download CSV or print report"]
    G --> H
```

## 16. Use Case Diagram

The actors below reflect the actual role names found in the repository.

```mermaid
flowchart LR
    Admin["Admin"]
    Manager["Manager"]
    Cashier["Cashier"]

    Login(("Login"))
    Dashboard(("View Dashboard"))
    POS(("Process POS Order"))
    Products(("Manage Products"))
    Categories(("Manage Categories"))
    Orders(("View Orders"))
    Receipts(("Print or Email Receipt"))
    Inventory(("Manage Inventory, Recipes, and Add-ons"))
    Discounts(("Manage Discounts"))
    Sales(("View Sales Reports"))
    Team(("Manage Team Accounts"))
    Settings(("Configure Business and Receipt Settings"))

    Admin --- Login
    Admin --- Dashboard
    Admin --- POS
    Admin --- Products
    Admin --- Categories
    Admin --- Orders
    Admin --- Receipts
    Admin --- Inventory
    Admin --- Discounts
    Admin --- Sales
    Admin --- Team
    Admin --- Settings

    Manager --- Login
    Manager --- Dashboard
    Manager --- POS
    Manager --- Products
    Manager --- Categories
    Manager --- Orders
    Manager --- Receipts
    Manager --- Inventory
    Manager --- Discounts
    Manager --- Sales
    Manager --- Settings

    Cashier --- Login
    Cashier --- Dashboard
    Cashier --- POS
    Cashier --- Orders
    Cashier --- Receipts
```

## 17. User Roles and Permissions

| Role | Description | Allowed Features |
| --- | --- | --- |
| `admin` | Highest-privilege operational user | Dashboard, POS, products, categories, orders, receipts, inventory, discounts, sales, settings, team management, user creation, role updates, account activation changes |
| `manager` | Operational manager with catalog, stock, and report authority | Dashboard, POS, products, categories, orders, receipts, inventory, discounts, sales, settings |
| `cashier` | Front-counter operator | Dashboard, POS, products, orders, receipts; discount application is still limited by discount `allowed_roles` and RPC checks |

Additional verified permission behavior:

- `RequireRole` protects `/inventory`, `/sales`, `/discounts`, and `/team`.
- `/team` is admin-only in the router.
- `create-user` Edge Function allows only active admins.
- `send-receipt-email` Edge Function allows active `admin`, `manager`, or `cashier`.
- SQL RPC functions enforce manager/admin restrictions for inventory and ingredient adjustments.
- Table-level RLS policies are enabled across the operational schema.

## 18. Features and Modules

| Module | Purpose | Verified Features | Role / User Access | Related Tables / APIs |
| --- | --- | --- | --- | --- |
| Authentication | Control system access | Login, logout, session restoration, inactive-account blocking, role-aware route access | All staff | Supabase Auth, `profiles`, `apiClient.login`, `apiClient.logout` |
| Dashboard / Overview | Provide operational summary | Revenue today, orders today, active product count, low-stock list, recent orders | Admin, Manager, Cashier | `orders`, `products`, `ingredients`, `sidebarDataClient.getDashboardSummary` |
| POS | Process customer orders | Product search, category filter, cart, add-ons, order type, discounts, payment selection, cash change, customer email, queue number, receipt-ready completion state | Admin, Manager, Cashier | `create_order`, `products`, `categories`, `discounts`, `product_addons` |
| Products | Maintain menu catalog | Product CRUD, activation/deactivation, price, stock quantity, image URL, low-stock threshold | Admin, Manager | `products`, `categories`, `apiClient.saveProduct`, `apiClient.toggleProduct` |
| Categories | Organize products | Category CRUD, sort order, active/inactive control | Admin, Manager | `categories`, `apiClient.saveCategory`, `apiClient.toggleCategory` |
| Orders | Review completed transactions | Search, pagination, item breakdown, payment reference display, receipt link | Admin, Manager, Cashier | `orders`, `order_items`, `order_item_addons`, `sidebarDataClient.getOrdersPage` |
| Inventory | Track raw materials | Ingredient CRUD, filtering, stock-health summaries, CSV export, print report | Admin, Manager | `ingredients`, `ingredient_adjustments`, `apiClient.saveIngredient`, `apiClient.adjustIngredient` |
| Recipes | Link ingredients to products | Product recipe mapping and removal | Admin, Manager | `product_ingredients`, `apiClient.productIngredients`, `apiClient.saveProductIngredient` |
| Add-ons | Define modifiers and usage | Add-on CRUD, add-on ingredient mapping, product-to-add-on linking | Admin, Manager | `product_addons`, `product_addon_ingredients`, `product_addon_links` |
| Discounts | Maintain promo and statutory discount rules | Discount CRUD, scope selection, allowed-role selection, expiration, enable/disable | Admin, Manager | `discounts`, `apiClient.saveDiscount`, `apiClient.toggleDiscount` |
| Sales | Monitor performance | Date-filtered summary, payment breakdown, category mix, best sellers, transaction list, CSV export, print report | Admin, Manager | `orders`, `order_items`, `products`, `sidebarDataClient.getSalesSummary`, `sidebarDataClient.getSalesOrdersPage` |
| Team / User Management | Administer staff accounts | Paginated profile list, role reassignment, account activation toggle, user creation | Admin | `profiles`, `create-user` Edge Function, `apiClient.updateProfile` |
| Settings | Reuse business and receipt preferences | Store profile, receipt labels, tax settings, logo URL/upload, stock warning preferences, auto-print flag, discount preferences, live receipt preview | All authenticated users can reach data through current policies; UI is mainly intended for Admin and Manager | `business_settings`, `apiClient.saveBusinessSettings`, `ReceiptDocument` |
| Receipt Handling | Present and deliver receipts | Dedicated receipt route, print-friendly receipt view, receipt email delivery | Admin, Manager, Cashier | `orders`, `order_items`, `order_item_addons`, `send-receipt-email` |

## 19. User Manual

### 19.1 Login

1. Open the application.
2. Enter a valid staff email and password on the login page.
3. Select `Open workspace`.
4. If credentials are valid and the matching `profiles` record is active, the system restores the session and redirects the user to the previous route or the POS page.
5. If login fails, the page shows an inline error message. If a session exists but the profile is inactive, the system signs the user out and displays an error.

### 19.2 Dashboard

1. After login, open `Overview`.
2. Review the four primary cards: revenue today, orders today, active products, and low stock.
3. Check recent orders for the latest completed tickets.
4. Review the low inventory panel for items that require replenishment.

### 19.3 POS Transaction

1. Open `POS`.
2. Search products or filter by category.
3. Select a product to add it to the cart.
4. If the product has add-ons, choose the modifier quantities and add the configured line item to the cart.
5. Adjust item quantity or remove items directly from the cart panel.
6. Set the order channel to `Dine in`, `Takeout`, or `Delivery`.
7. Select `Charge customer`.
8. Apply a discount if needed.
9. Choose the payment method.
10. If paying by cash, enter the tendered amount.
11. If using `gcash`, `qr`, or `instapay`, enter the payment reference if required by current settings.
12. Optionally add an order note, payment note, and customer email.
13. Select `Complete order`.
14. When the order succeeds, note the generated order number and queue number, then open the receipt page if needed.

### 19.4 Product Management

1. Open `Products`.
2. Review categories in the left panel and products in the grid.
3. Use the search field to filter by product name, SKU, or description.
4. Select `New category` or `New product` if you have edit access.
5. Fill in the required form values and save.
6. To update an existing record, use `Edit`.
7. To hide or restore a category or product, use `Hide`, `Restore`, or `Archive`.
8. Use the `Manage recipe in Inventory` link to connect product recipes.

### 19.5 Orders

1. Open `Orders`.
2. Search by order number, queue number, payment method, customer email, payment reference, or note.
3. Open the order card to review line items and totals.
4. Use `Print receipt` to open the receipt page in a new tab.

### 19.6 Sales

1. Open `Sales`.
2. Choose the `From` and `To` dates.
3. Review the summary cards for total sales, total orders, average order value, and best seller.
4. Review the daily trend, payment breakdown, and category mix panels.
5. Search the transaction table if needed.
6. Use `Download report` to export CSV or `Print report` for a print-friendly report.

### 19.7 Inventory

1. Open `Inventory`.
2. Choose one of the available tabs: `Ingredients`, `Stock Movement`, `Recipes`, or `Add-ons`.
3. In `Ingredients`, search and filter inventory, then create or edit ingredient records if you have access.
4. In `Stock Movement`, choose an ingredient, set adjustment type and quantity, add a reason, and save the movement.
5. In `Recipes`, choose a product, then attach ingredients and required quantities.
6. In `Add-ons`, manage modifier definitions, modifier ingredient usage, and product-to-add-on links.

### 19.8 Discounts

1. Open `Discounts`.
2. Search or browse existing discount rules.
3. Select `New discount` to add a new rule.
4. Set the code, name, scope, value type, amount, description, allowed roles, and optional expiry date.
5. Enable or disable the discount as needed.

### 19.9 Team / User Management

1. Open `Team` as an admin user.
2. Search existing users by name, email, or role.
3. Update a role directly from the role chips.
4. Deactivate or reactivate an account using the status button.
5. Select `Add user` to create a new account.
6. Enter full name, email, role, and a compliant temporary password, then submit.

### 19.10 Settings

1. Open `Settings`.
2. Edit store profile details, receipt text, POS preferences, discount preferences, and branding.
3. Optionally upload a small image to use as the logo.
4. Review the live receipt preview on the right side.
5. Select `Save settings` to persist changes to `business_settings`.

## 20. Administrator Manual

Admin users can perform all major configuration and access-control tasks in the repository's active implementation:

1. Create staff accounts through the `Team` page and the `create-user` Edge Function.
2. Reassign roles between `admin`, `manager`, and `cashier`.
3. Activate or deactivate user accounts in the `profiles` table through the Team interface.
4. Set up categories, products, prices, stock levels, and product visibility.
5. Configure ingredient inventory, stock movements, recipes, and add-ons.
6. Create, enable, disable, and expire discount rules.
7. Review dashboard and sales reports for business oversight.
8. Configure business, receipt, branding, tax, and POS behavior settings.
9. Use the receipt page to print or email completed receipts.

Database backup, disaster recovery, and production maintenance procedures are Not explicitly shown in the repository.

## 21. Staff / Cashier Manual

Cashier-oriented usage in the current implementation is centered on daily service operations:

1. Sign in using a valid staff account.
2. Review dashboard cards for the day's current state.
3. Open `POS` and search or filter products.
4. Add products and modifiers to the cart.
5. Confirm the order channel.
6. Open checkout, choose the payment method, and provide cash or reference details as required.
7. Optionally add customer email and notes.
8. Complete the order and confirm the generated order and queue number.
9. Open the receipt page to print or email the receipt if needed.
10. Use `Orders` to look up previous transactions during service.

Common cashier-facing restrictions in the repository:

- Cashiers are redirected away from `Inventory`, `Sales`, `Discounts`, and `Team`.
- Cashiers cannot use inventory adjustment RPC functions directly.
- Manual discount application is still validated by role rules in the database layer.

## 22. Installation and Setup Guide

### Prerequisites

- Node.js 22 or later
- npm
- A Supabase project
- Supabase dashboard or equivalent migration workflow access
- Optional: Supabase CLI for Edge Function deployment
- Optional: PHP 8.2+ if you intend to inspect or run the Laravel scaffold

### 22.1 Clone the Repository

```powershell
git clone <repository-url>
cd cafe
```

### 22.2 Install Dependencies

```powershell
npm install
```

### 22.3 Configure Frontend Environment Variables

Create `apps/frontend/.env`:

```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

### 22.4 Apply Supabase Database Migrations

The repository contains SQL migrations in `supabase/migrations/`. Apply them in chronological order.

Recommended file order:

1. `20260510000001_init_cafe_pos.sql`
2. `20260510000002_cozy_cafe_operations_phase.sql`
3. `20260510000003_security_cleanup.sql`
4. `20260510000004_fix_pos_rpc_ambiguous_columns.sql`
5. `20260511000005_ingredient_inventory_addons_admin_users.sql`
6. `20260511000006_fix_inventory_addons_schema.sql`
7. `20260511000007_seed_inventory_addons_demo_data.sql`
8. `20260512000001_fix_create_order_ambiguous_id.sql`
9. `20260514000008_business_settings_and_queue_numbers.sql`
10. `20260516000009_performance_search_indexes.sql`

The exact migration command is Not explicitly shown in the repository.

### 22.5 Seed Demo Users

The root script is:

```powershell
npm run seed:supabase-users
```

The script reads `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` from the shell environment, or falls back to same-named process values if already exported. Automatic loading from `.env` is Not explicitly shown in the repository, so provide the values in your shell before running the script if needed.

### 22.6 Configure Supabase Edge Functions

Create a private file at `supabase/functions/.env.local`:

```env
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-email@gmail.com
SMTP_PASS=your_google_app_password
SMTP_FROM_NAME=Cozy Cafe POS
SMTP_FROM_EMAIL=your-email@gmail.com
SMTP_REPLY_TO=your-email@gmail.com
```

Commands explicitly shown in the repository documentation:

```powershell
npx supabase secrets set --env-file supabase/functions/.env.local
npx supabase functions deploy send-receipt-email
npx supabase functions serve send-receipt-email --env-file supabase/functions/.env.local
```

### 22.7 Run the Frontend

For the active application runtime:

```powershell
npm run dev
```

Equivalent explicit frontend command:

```powershell
npm run dev:frontend
```

### 22.8 Build the Frontend

```powershell
npm run build:frontend
```

### 22.9 Run Tests

Frontend:

```powershell
npm run test:frontend
```

Backend scaffold:

```powershell
npm run test:backend
```

### 22.10 Optional: Start the Laravel Scaffold

The repository includes helper commands for the Laravel scaffold:

```powershell
npm run dev:backend
npm run dev:legacy
```

This backend is not the primary API path for the current POS implementation.

## 23. Environment Variables

### Frontend Runtime

| Variable | Description | Required | Example |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL used by the browser client | Yes | `your_supabase_url` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key used by the browser client | Yes | `your_supabase_publishable_key` |

### Root / Demo Seed Script

| Variable | Description | Required | Example |
| --- | --- | --- | --- |
| `SUPABASE_URL` | Supabase project URL for the demo-user seed script | Required for seed script if not otherwise exported | `your_supabase_url` |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key for the demo-user seed script | Required for seed script if not otherwise exported | `your_supabase_publishable_key` |

### Supabase Edge Functions

| Variable | Description | Required | Example |
| --- | --- | --- | --- |
| `SUPABASE_URL` | Supabase project URL used by Edge Functions | Yes | `your_supabase_url` |
| `SUPABASE_ANON_KEY` | Supabase anon key used to validate caller context | Yes | `your_supabase_anon_key` |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key used for privileged server-side actions | Yes | `your_supabase_service_role_key` |
| `SMTP_HOST` | SMTP server hostname | Yes for receipt email | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP server port | Yes for receipt email | `465` |
| `SMTP_SECURE` | SMTP secure-transport flag | Yes for receipt email | `true` |
| `SMTP_USER` | SMTP username | Yes for receipt email | `your-email@gmail.com` |
| `SMTP_PASS` | SMTP password or app password | Yes for receipt email | `your_google_app_password` |
| `SMTP_FROM_NAME` | Sender display name | Yes for receipt email | `Cozy Cafe POS` |
| `SMTP_FROM_EMAIL` | Sender email address | Yes for receipt email | `your-email@gmail.com` |
| `SMTP_REPLY_TO` | Reply-to email address | No | `your-email@gmail.com` |

### Laravel Scaffold Environment

Laravel `.env` values for a production-ready backend implementation are Not explicitly shown in the repository beyond the default Laravel scaffold conventions.

## 24. Deployment Guide

### Frontend Deployment

The repository contains `vercel.json`, which shows a Vercel-ready frontend setup:

- Install command: `npm install`
- Build command: `npm run build --workspace @cafe/frontend`
- Output directory: `apps/frontend/dist`
- Framework: `vite`
- SPA rewrite: all paths rewrite to `index.html`

### Docker-Based Multi-Service Setup Present in the Repository

`docker-compose.yml` defines:

- `frontend`
- `backend`
- `nginx`
- `postgres`
- `redis`

This stack is useful as infrastructure reference, but it does not match the active Supabase-first runtime exactly. In particular, the live frontend currently reads and writes through Supabase rather than the local Postgres service.

### Backend / API Deployment

Production deployment details for a completed Laravel API implementation are Not explicitly shown in the repository.

### Database and Edge Functions

- Apply the SQL migration files in `supabase/migrations/`.
- Set function secrets using `npx supabase secrets set --env-file supabase/functions/.env.local`.
- Deploy `create-user` and `send-receipt-email` with JWT verification enabled.

### Common Deployment Issues

| Issue | Likely Cause | Action |
| --- | --- | --- |
| Frontend loads but data fails | Supabase URL/key mismatch | Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` |
| Orders or inventory pages fail with schema errors | Migrations are missing or incomplete | Reapply SQL migrations in the correct order |
| Receipt email fails | SMTP secrets missing or invalid | Recheck SMTP values and redeploy function secrets |
| Team page cannot create users | `SUPABASE_SERVICE_ROLE_KEY` missing or requester is not admin | Verify Edge Function secrets and caller role |
| SPA route 404 on deployment | Missing rewrite support | Use the Vercel rewrite or equivalent SPA fallback |

## 25. Testing and Validation

### Automated Testing Status

| Area | Status |
| --- | --- |
| Frontend | Vitest is configured, but active feature-specific tests are Not explicitly shown in the frontend source tree. |
| Laravel backend scaffold | Default example tests are present. |
| Supabase SQL / Edge Functions | Manual validation is implied; automated integration tests are Not explicitly shown in the repository. |

### Available Commands

```powershell
npm run test:frontend
npm run test:backend
npm run build:frontend
```

### Recommended Manual Testing Checklist

- Verify login succeeds for active demo or real staff accounts.
- Verify inactive accounts are blocked after profile lookup.
- Verify product and category CRUD works for admin/manager.
- Verify POS order creation works for products without recipes.
- Verify POS order creation works for products with recipes and linked add-ons.
- Verify payment calculation for cash, including change.
- Verify required reference validation for `gcash`, `qr`, and `instapay` when the setting is enabled.
- Verify discount application and role restrictions.
- Verify receipt page generation and print layout.
- Verify receipt email sending when SMTP and Edge Functions are configured.
- Verify order list search and receipt access.
- Verify sales summary loading, date filtering, transaction search, and CSV export.
- Verify ingredient creation, adjustment logging, recipe linking, and add-on ingredient linking.
- Verify inventory deduction after qualifying orders.
- Verify team account creation and role/status updates.
- Verify settings save correctly and update the receipt preview.
- Verify the frontend production build completes successfully.
- Verify the interface remains usable on desktop and mobile widths.

## 26. Performance and Optimization Notes

The repository contains several concrete optimization practices:

- React Router pages are lazy-loaded through `route-preload.ts`.
- Vite `manualChunks` separates `react`, `query`, `motion`, and `ui` bundles.
- React Query applies shared `staleTime`, `gcTime`, retry, and retry-delay behavior in `query-client.ts`.
- `keepPreviousData` is used for paginated list screens to reduce visible loading churn.
- Orders, products, inventory, discounts, team, and sales transaction lists use paginated queries.
- Orders and sales search inputs use `setTimeout` debouncing or `useDeferredValue`.
- Supabase fetch calls use a 20-second timeout and retry GET/HEAD requests on selected retryable status codes.
- Queries use explicit column selection rather than broad `select(*)` payloads.
- `ProductImage` uses `loading="lazy"` for product cards.
- Database performance indexes are explicitly added in `20260516000009_performance_search_indexes.sql`, including trigram indexes for search-heavy fields.

## 27. Security Considerations

- Authentication is handled through Supabase Auth sessions.
- Application roles are stored in `profiles.role` and checked in both frontend guards and database logic.
- Row Level Security is enabled on the main operational tables.
- Inventory and ingredient adjustment RPCs enforce manager/admin restrictions in SQL.
- The `create-user` Edge Function checks that the caller is an active admin before using the service role key.
- The `send-receipt-email` Edge Function checks that the caller is an active staff member before sending.
- SMTP credentials are kept server-side in Edge Function secrets and are not intended for the browser bundle.
- Service role access is confined to server-side Edge Functions.
- The frontend currently includes fallback Supabase client values in `apps/frontend/src/lib/supabase.ts` and concrete sample values in `apps/frontend/.env.example`; deployments should override these with environment-specific values and avoid relying on hardcoded defaults.
- `business_settings` policies currently allow authenticated reads and updates, and the `/settings` route is not role-guarded. This is a verified security hardening concern.

## 28. Error Handling

| Scenario | Verified Behavior |
| --- | --- |
| Session restoration | `AuthBootstrap` attempts to restore the session and shows toast errors if restoration fails. |
| Invalid or inactive login | Login page shows inline errors; inactive profile lookup forces sign-out and reports the problem. |
| Route failures | `RouteErrorBoundary` presents an error screen with a return-to-login action. |
| Loading states | Pages use skeleton cards, table skeletons, or loading messages during fetches. |
| Empty states | Dashboard, products, orders, sales, inventory, discounts, and team pages show dedicated empty-state cards. |
| Failed Supabase reads | Pages typically render `PageErrorState` with a retry button. |
| Long-running network requests | Supabase client fetch wrapper aborts slow requests and returns a user-facing timeout message. |
| Setup or schema mismatch | The app throws `SupabaseSchemaSetupError` for missing tables or relationships and surfaces setup guidance. |
| Receipt page lookup failure | Receipt page shows a compact error card when an order cannot be loaded. |
| Receipt email failure | The receipt page shows a toast with error details from the Edge Function or SMTP layer. |
| Checkout validation errors | The cart panel translates database and validation failures into user-friendly toast messages. |

## 29. Screenshots

> Add screenshots of the following screens:
> - Login Page
> - Dashboard / Overview
> - POS Page
> - Products Page
> - Orders Page
> - Inventory Page
> - Sales Page
> - Discounts Page
> - Team Page
> - Settings Page
> - Receipt Preview

Screenshots are Not explicitly shown in the repository. A logo asset is present at `apps/frontend/public/cozy-cafe-pos-logo.png`.

## 30. Future Enhancements

The following are realistic future enhancements and should not be interpreted as current features:

- Offline order buffering and deferred synchronization
- Real payment gateway integration for digital payment methods
- Receipt printer hardware integration
- Barcode scanner support
- Advanced analytics and richer charting
- Inventory forecasting and reorder suggestions
- Audit logs for critical administrative actions
- Backup and restore procedures
- Customer loyalty and membership support
- Improved mobile-first POS ergonomics
- Multi-branch operation support
- Export to additional formats such as PDF or spreadsheet workbooks
- Stricter route and policy enforcement for settings and other sensitive modules

## 31. Project Structure

```text
cafe/
|-- apps/
|   |-- frontend/                  # Active React + Vite application
|   |-- backend/                   # Laravel 12 scaffold
|   `-- backend-scaffold-backup/   # Richer reference backend backup
|-- docs/
|   |-- api/                       # Draft API contract documentation
|   |-- architecture/              # Planned architecture notes
|   `-- runbooks/                  # Bootstrap notes
|-- infrastructure/
|   |-- docker/                    # Frontend and backend Dockerfiles
|   `-- nginx/                     # Nginx reverse-proxy config
|-- packages/
|   |-- shared-types/              # Shared TypeScript domain contracts
|   `-- ui-kit/                    # Small shared UI foundation
|-- scripts/
|   `-- seed-supabase-demo-users.mjs
|-- supabase/
|   |-- functions/                 # Edge Functions and shared helpers
|   `-- migrations/                # SQL schema, RPC, policy, and seed files
|-- tools/                         # Bundled PHP and Composer runtime files
|-- docker-compose.yml
|-- package.json
|-- vercel.json
`-- README.md
```

### Key Folders and Files

| Path | Purpose |
| --- | --- |
| `apps/frontend/src/pages` | Route-level user screens |
| `apps/frontend/src/components` | Reusable UI and page-specific components |
| `apps/frontend/src/stores` | Zustand stores for auth and POS state |
| `apps/frontend/src/services/api-client.ts` | Main Supabase data-access layer |
| `apps/frontend/src/services/sidebar-data.ts` | Paginated and summary query helpers for overview pages |
| `packages/shared-types/src/index.ts` | Shared domain and payload type definitions |
| `supabase/migrations` | Database schema, RLS, indexes, and RPC logic |
| `supabase/functions/create-user` | Admin-only staff account creation function |
| `supabase/functions/send-receipt-email` | Receipt email delivery function |
| `docs/api/api-contract.md` | Draft REST contract, not the active runtime path |
| `vercel.json` | Frontend deployment configuration |

## 32. Troubleshooting

| Problem | Likely Cause | Suggested Solution |
| --- | --- | --- |
| `Missing Supabase environment variables.` | Frontend runtime variables not supplied | Check `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` |
| Login works in Auth but app still rejects the user | Missing or inactive `profiles` row | Confirm migrations ran and the user has an active profile |
| Orders page or Sales page reports schema or relationship issues | Supabase migrations not fully applied | Reapply migrations in chronological order |
| POS checkout fails with stock errors | Product or ingredient quantity is below demand | Restock the product or ingredients, then retry |
| POS checkout requires a reference unexpectedly | `require_payment_reference` is enabled in `business_settings` | Provide a reference or change the setting |
| Receipt email fails | SMTP secrets missing, invalid, or provider blocked | Recheck SMTP configuration and redeploy function secrets |
| Team page cannot create users | Caller is not admin or service role key is missing | Sign in as admin and verify Edge Function secrets |
| `npm run seed:supabase-users` fails immediately | Required Supabase values are not in the shell environment | Export `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` before running |
| Build fails in the frontend | Dependencies are missing or install incomplete | Run `npm install` again, then rerun `npm run build:frontend` |
| Local Docker stack does not behave like the live app | Docker stack uses local Postgres/Redis while active app uses Supabase | Treat Docker files as infrastructure reference, not a 1:1 mirror of the active Supabase runtime |

## 33. Contributors

- Developer: [Name]
- Project: Cozy Cafe POS System

Contributor identities are Not explicitly shown in the repository.

## 34. License

License information has not yet been specified.

## 35. References

- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vite.dev/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [Supabase Documentation](https://supabase.com/docs)
- [TanStack Query Documentation](https://tanstack.com/query/latest)
- [Zustand Documentation](https://zustand.docs.pmnd.rs/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Zod Documentation](https://zod.dev/)
- [React Hook Form Documentation](https://react-hook-form.com/)
- [Vercel Documentation](https://vercel.com/docs)
- [Laravel Documentation](https://laravel.com/docs)
