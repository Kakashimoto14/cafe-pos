import type { AppRole } from "@cafe/shared-types";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useDemo } from "@/hooks/use-demo";
import { isDemoMode } from "@/lib/demo-mode";
import { useAuthStore } from "@/stores/auth-store";
import { cn } from "@/utils/cn";

const roles: Array<{ value: AppRole; label: string }> = [
  { value: "cashier", label: "Cashier" },
  { value: "manager", label: "Manager" },
  { value: "admin", label: "Admin" }
];

export function DemoBar() {
  const navigate = useNavigate();
  const role = useAuthStore((state) => state.user?.role);
  const { enterDemo, resetDemo, leaveDemo } = useDemo();

  if (!isDemoMode()) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-x-1 gap-y-1 sm:gap-x-4 border-b border-line bg-tint px-3 py-1.5 text-[13px] text-ink-soft sm:text-sm print:hidden md:px-6">
      <p className="mr-auto">
        <span className="font-semibold text-ink">
          Demo<span className="hidden sm:inline"> store.</span>
        </span>
        <span className="hidden sm:inline"> Sample data, kept only in this browser.</span>
      </p>
      <div role="group" aria-label="View the demo as" className="flex items-center gap-0.5 sm:gap-1">
        {roles.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={role === option.value}
            onClick={() => void enterDemo(option.value)}
            className={cn("rounded px-1.5 py-1 sm:px-2 font-medium transition-colors", role === option.value ? "bg-ink text-canvas" : "hover:text-ink")}
          >
            {option.label}
          </button>
        ))}
      </div>
      <div className="flex items-center sm:gap-1">
        <button
          type="button"
          className="rounded px-1.5 py-1 sm:px-2 font-medium hover:text-ink"
          onClick={() => {
            void resetDemo().then(() => {
              navigate("/pos");
              toast.success("Demo reset to its starting data.");
            });
          }}
        >
          Reset
        </button>
        <button type="button" className="rounded px-1.5 py-1 sm:px-2 font-medium hover:text-ink" onClick={leaveDemo}>
          Leave
        </button>
      </div>
    </div>
  );
}
