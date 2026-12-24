import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { DemoBar } from "@/components/demo/DemoBar";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { Skeleton } from "@/components/ui/skeleton";

export function AppShell() {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[204px_minmax(0,1fr)] print:block">
      <a href="#main" className="sr-only z-50 rounded bg-crema px-4 py-2 font-semibold text-crema-ink focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <Sidebar />
      <div className="flex min-h-dvh min-w-0 flex-col">
        <DemoBar />
        <Topbar />
        <main id="main" tabIndex={-1} className="flex-1 px-4 pb-28 pt-5 outline-none md:px-6 lg:pb-8 print:p-0">
          <Suspense
            fallback={
              <div className="space-y-5" aria-busy="true">
                <Skeleton className="h-9 w-52" />
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <Skeleton key={index} className="h-36 w-full" />
                  ))}
                </div>
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
