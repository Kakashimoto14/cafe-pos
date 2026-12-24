import { startTransition, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight } from "lucide-react";
import { useForm } from "react-hook-form";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import type { AppRole } from "@cafe/shared-types";
import { BrandMark } from "@/components/branding/BrandLogo";
import { CounterPreview } from "@/components/landing/CounterPreview";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/hooks/use-demo";
import { apiClient } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth-store";

const STAFF_DEVICE_KEY = "cozy-pos-staff-device";

const loginSchema = z.object({
  email: z.string().email("Enter your staff email address."),
  password: z.string().min(4, "Enter your password.")
});

type LoginValues = z.infer<typeof loginSchema>;

const demoRoles: Array<{ role: AppRole; label: string; detail: string }> = [
  { role: "cashier", label: "Cashier", detail: "Till, orders and receipts" },
  { role: "manager", label: "Manager", detail: "Adds stock, recipes, discounts and sales" },
  { role: "admin", label: "Admin", detail: "Adds staff accounts" }
];

function isStaffDevice() {
  try {
    return window.localStorage.getItem(STAFF_DEVICE_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberStaffDevice() {
  try {
    window.localStorage.setItem(STAFF_DEVICE_KEY, "1");
  } catch {
    // Only a convenience: the sign-in form just will not open by default.
  }
}

function StaffSignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const setSession = useAuthStore((state) => state.setSession);
  const form = useForm<LoginValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });
  const { errors } = form.formState;
  const loginMutation = useMutation({
    mutationFn: (values: LoginValues) => apiClient.login(values),
    onSuccess: (result) => {
      rememberStaffDevice();
      setSession(result.session, result.user);
      onSignedIn();
    }
  });

  return (
    <form className="max-w-md space-y-4" noValidate onSubmit={form.handleSubmit((values) => loginMutation.mutate(values))}>
      <label className="space-y-2">
        <span className="text-sm font-medium text-ink-soft">Email</span>
        <input
          {...form.register("email")}
          type="email"
          autoFocus
          autoComplete="username"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "email-error" : undefined}
          className="h-12 w-full rounded-lg px-3"
        />
        {errors.email ? (
          <p id="email-error" className="text-sm text-danger">
            {errors.email.message}
          </p>
        ) : null}
      </label>
      <label className="space-y-2">
        <span className="text-sm font-medium text-ink-soft">Password</span>
        <input
          {...form.register("password")}
          type="password"
          autoComplete="current-password"
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? "password-error" : undefined}
          className="h-12 w-full rounded-lg px-3"
        />
        {errors.password ? (
          <p id="password-error" className="text-sm text-danger">
            {errors.password.message}
          </p>
        ) : null}
      </label>
      {loginMutation.isError ? (
        <p role="alert" className="text-sm text-danger">
          {loginMutation.error.message}
        </p>
      ) : null}
      <Button className="w-full" size="lg" type="submit" disabled={loginMutation.isPending}>
        {loginMutation.isPending ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const { enterDemo } = useDemo();
  const [showSignIn, setShowSignIn] = useState(isStaffDevice);
  const requested = (location.state as { from?: string } | null)?.from;
  const from = requested && requested !== "/" ? requested : "/pos";

  if (user) {
    return <Navigate to={from} replace />;
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1320px] flex-col px-5 md:px-10">
      <header className="flex h-20 items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandMark className="h-11 w-11 text-crema" />
          <span className="font-display text-xl">Cozy Cafe POS</span>
        </div>
        <Button variant="ghost" type="button" onClick={() => setShowSignIn((open) => !open)}>
          {showSignIn ? "Try the demo" : "Staff sign in"}
        </Button>
      </header>

      <main className="grid flex-1 content-start items-center gap-x-8 gap-y-12 pb-16 pt-6 min-[900px]:grid-cols-2 min-[900px]:pt-[clamp(1.5rem,10vh,7rem)] xl:gap-x-16">
        <div>
          <h1 className="max-w-[13ch] font-display text-[clamp(2.4rem,5.2vw,4.4rem)] leading-[1.02]">The till that knows what’s left on the shelf.</h1>
          <p className="mt-6 max-w-[48ch] text-pretty text-lg leading-relaxed text-ink-soft">
            Every drink you ring up takes its beans, milk and cups off your stock. Receipts, discounts and the day’s sales are in the same app.
          </p>

          <div className="mt-9">
            {showSignIn ? (
              <>
                <h2 className="mb-4 text-lg font-semibold">Staff sign in</h2>
                <StaffSignIn onSignedIn={() => startTransition(() => navigate(from, { replace: true }))} />
              </>
            ) : (
              <>
                <h2 className="text-lg font-semibold">Try it as a cashier, manager or admin</h2>
                <ul className="mt-3 max-w-lg divide-y divide-line border-y border-line">
                  {demoRoles.map((option) => (
                    <li key={option.role}>
                      <button
                        type="button"
                        onClick={() => void enterDemo(option.role).then(() => navigate("/pos", { replace: true }))}
                        className="group flex w-full items-center gap-4 px-2 py-4 text-left transition-colors hover:bg-crema hover:text-crema-ink"
                      >
                        <span className="w-24 text-lg font-semibold">{option.label}</span>
                        <span className="flex-1 text-[15px] text-ink-soft group-hover:text-crema-ink">{option.detail}</span>
                        <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-sm text-ink-mute">No account needed. The demo uses sample data and stays in your browser.</p>
              </>
            )}
          </div>
        </div>

        <div className="justify-self-center min-[900px]:justify-self-end">
          <CounterPreview />
        </div>
      </main>
    </div>
  );
}
