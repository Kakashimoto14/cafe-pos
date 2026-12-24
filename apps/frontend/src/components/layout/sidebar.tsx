import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BadgePercent, BarChart3, Boxes, Coffee, MoreHorizontal, Package2, ReceiptText, Settings2, TrendingUp, Users2 } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import type { AppRole } from "@cafe/shared-types";
import { BrandMark } from "@/components/branding/BrandLogo";
import { prefetchSidebarTarget } from "@/lib/app-queries";
import { useAuthStore } from "@/stores/auth-store";
import { canManageDiscounts, canManageInventory, canManageTeam, canViewSales, canViewSettings } from "@/utils/roles";
import { cn } from "@/utils/cn";

const PHONE_TABS = 4;

function buildNavItems(role?: AppRole) {
  return [
    { to: "/pos", label: "Till", icon: Coffee, visible: true },
    { to: "/", label: "Overview", icon: BarChart3, visible: true },
    { to: "/orders", label: "Orders", icon: ReceiptText, visible: true },
    { to: "/products", label: "Products", icon: Package2, visible: true },
    { to: "/inventory", label: "Inventory", icon: Boxes, visible: canManageInventory(role) },
    { to: "/sales", label: "Sales", icon: TrendingUp, visible: canViewSales(role) },
    { to: "/discounts", label: "Discounts", icon: BadgePercent, visible: canManageDiscounts(role) },
    { to: "/team", label: "Team", icon: Users2, visible: canManageTeam(role) },
    { to: "/settings", label: "Settings", icon: Settings2, visible: canViewSettings(role) }
  ].filter((item) => item.visible);
}

export function Sidebar() {
  const queryClient = useQueryClient();
  const location = useLocation();
  const role = useAuthStore((state) => state.user?.role);
  const [moreOpen, setMoreOpen] = useState(false);
  const items = buildNavItems(role);
  const tabs = items.slice(0, PHONE_TABS);
  const more = items.slice(PHONE_TABS);
  const moreActive = more.some((item) => item.to === location.pathname);
  const prefetch = (to: string) => void prefetchSidebarTarget(queryClient, to, role);

  useEffect(() => setMoreOpen(false), [location.pathname]);

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-panel print:hidden lg:flex">
        <div className="flex items-center gap-2.5 px-5 pb-6 pt-5">
          <BrandMark className="h-10 w-10 text-crema" />
          <span className="font-display text-lg leading-none">Cozy Cafe</span>
        </div>
        <nav aria-label="Main" className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              onMouseEnter={() => prefetch(to)}
              onFocus={() => prefetch(to)}
              className={({ isActive }) =>
                cn(
                  "mb-0.5 flex h-11 items-center gap-3 rounded-lg px-3 text-[15px] font-medium transition-colors",
                  isActive ? "bg-crema text-crema-ink" : "text-ink-soft hover:bg-tint hover:text-ink"
                )
              }
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-panel pb-[env(safe-area-inset-bottom)] print:hidden lg:hidden"
      >
        {moreOpen ? (
          <div id="more-pages" className="grid grid-cols-2 gap-1 border-b border-line p-2 sm:grid-cols-3">
            {more.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) => cn("flex h-12 items-center gap-3 rounded-lg px-3 font-medium", isActive ? "bg-crema text-crema-ink" : "text-ink-soft")}
              >
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </div>
        ) : null}
        <div className="flex">
          {tabs.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) => cn("flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium", isActive ? "text-crema" : "text-ink-soft")}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
          {more.length > 0 ? (
            <button
              type="button"
              aria-expanded={moreOpen}
              aria-controls="more-pages"
              onClick={() => setMoreOpen((open) => !open)}
              className={cn("flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium", moreActive || moreOpen ? "text-crema" : "text-ink-soft")}
            >
              <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
              More
            </button>
          ) : null}
        </div>
      </nav>
    </>
  );
}
