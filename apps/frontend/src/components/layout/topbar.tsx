import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, BadgePercent, Bell, CheckCircle2, LogOut, Moon, ReceiptText, Sun } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { appQueryOptions } from "@/lib/app-queries";
import { apiClient } from "@/services/api-client";
import { useCafeSettings } from "@/hooks/use-cafe-settings";
import { BUSINESS_TIME_ZONE } from "@/lib/business-time";
import { isDemoMode, setDemoRole } from "@/lib/demo-mode";
import { useThemeStore } from "@/lib/theme";
import { useAuthStore } from "@/stores/auth-store";

const clockFormat = new Intl.DateTimeFormat("en-PH", {
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: BUSINESS_TIME_ZONE
});

function StoreClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(timer);
  }, []);

  return <time dateTime={now.toISOString()}>{clockFormat.format(now)}</time>;
}

const iconButton = "grid h-10 w-10 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-tint hover:text-ink";

export function Topbar() {
  const queryClient = useQueryClient();
  const settings = useCafeSettings().data;
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const clearSession = useAuthStore((state) => state.clearSession);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [clearedNotifications, setClearedNotifications] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);

  const dashboardQuery = useQuery({
    ...appQueryOptions.dashboard(),
    enabled: notificationsOpen
  });
  const discountsQuery = useQuery({
    ...appQueryOptions.discounts({ page: 1, limit: 12, activeOnly: true }),
    enabled: notificationsOpen
  });

  const notifications = useMemo(() => {
    if (clearedNotifications) {
      return [];
    }

    const lowIngredients = (dashboardQuery.data?.lowStockIngredients ?? []).slice(0, 3).map((ingredient) => ({
      id: `ingredient-${ingredient.id}`,
      icon: AlertTriangle,
      title: `${ingredient.name} is low`,
      detail: `${ingredient.quantityOnHand} ${ingredient.unit} left, alert at ${ingredient.lowStockThreshold}`
    }));
    const lowStock = (dashboardQuery.data?.lowStockItems ?? [])
      .filter((product) => product.stockQuantity <= product.lowStockThreshold)
      .slice(0, 3)
      .map((product) => ({
        id: `stock-${product.id}`,
        icon: AlertTriangle,
        title: `${product.name} is low`,
        detail: `${product.stockQuantity} left, alert at ${product.lowStockThreshold}`
      }));
    const latestOrder = dashboardQuery.data?.recentOrders[0]
      ? [
          {
            id: `order-${dashboardQuery.data.recentOrders[0].id}`,
            icon: ReceiptText,
            title: `Order ${dashboardQuery.data.recentOrders[0].orderNumber} completed`,
            detail: `${dashboardQuery.data.recentOrders[0].cashierName}, ${dashboardQuery.data.recentOrders[0].paymentMethod.toUpperCase()}`
          }
        ]
      : [];
    const promoReminder = (discountsQuery.data?.data ?? []).some((discount) => discount.scope === "promo")
      ? [
          {
            id: "promo-reminder",
            icon: BadgePercent,
            title: "Promo codes are active",
            detail: "Review available promos before peak service."
          }
        ]
      : [];

    return [...lowIngredients, ...lowStock, ...latestOrder, ...promoReminder];
  }, [clearedNotifications, dashboardQuery.data, discountsQuery.data]);

  const logoutMutation = useMutation({
    mutationFn: () => apiClient.logout(),
    onSettled: () => {
      if (isDemoMode()) {
        setDemoRole(null);
      }
      queryClient.clear();
      clearSession();
      navigate("/login", { replace: true });
    }
  });

  useEffect(() => {
    if (!notificationsOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!notificationRef.current?.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setNotificationsOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [notificationsOpen]);

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-1 border-b border-line bg-canvas px-4 print:hidden md:px-6">
      <div className="mr-auto min-w-0 truncate text-sm text-ink-soft">
        <span className="font-semibold text-ink">{settings?.branchName || "Main Counter"}</span>
        <span className="mx-2 text-ink-mute" aria-hidden="true">
          /
        </span>
        <StoreClock />
      </div>

      <div className="relative" ref={notificationRef}>
        <button
          className={iconButton}
          type="button"
          aria-expanded={notificationsOpen}
          aria-label="Notifications"
          onClick={() => setNotificationsOpen((open) => !open)}
        >
          <Bell className="h-[18px] w-[18px]" />
          {notifications.length > 0 ? <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-danger" /> : null}
        </button>

        {notificationsOpen ? (
          <div className="absolute right-0 mt-2 w-[min(340px,calc(100vw-2rem))] rounded-xl border border-line-strong bg-panel p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold">Alerts</h2>
              {notifications.length > 0 ? (
                <button type="button" className="text-sm font-semibold text-crema hover:underline" onClick={() => setClearedNotifications(true)}>
                  Mark read
                </button>
              ) : null}
            </div>
            {dashboardQuery.isLoading ? (
              <p className="mt-3 text-sm text-ink-soft">Checking stock and orders...</p>
            ) : notifications.length === 0 ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-ink-soft">
                <CheckCircle2 className="h-4 w-4 text-ok" />
                Nothing needs attention.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {notifications.map((notification) => (
                  <li key={notification.id} className="flex gap-3 py-3 last:pb-0">
                    <notification.icon className="mt-0.5 h-4 w-4 shrink-0 text-crema" />
                    <div className="text-sm">
                      <div className="font-semibold">{notification.title}</div>
                      <div className="mt-0.5 text-ink-soft">{notification.detail}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>

      <button type="button" className={iconButton} onClick={toggleTheme} aria-label={theme === "dark" ? "Use light theme" : "Use dark theme"}>
        {theme === "dark" ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
      </button>

      <div className="mx-2 hidden text-right text-sm leading-tight sm:block">
        <div className="font-semibold">{user?.name ?? "Terminal user"}</div>
        <div className="capitalize text-ink-mute">{user?.role ?? "operator"}</div>
      </div>

      <button type="button" className={iconButton} onClick={() => logoutMutation.mutate()} disabled={logoutMutation.isPending} aria-label="Log out">
        <LogOut className="h-[18px] w-[18px]" />
      </button>
    </header>
  );
}
