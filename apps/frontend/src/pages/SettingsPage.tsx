import { type ChangeEvent, type FormEvent, type ReactNode, useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Building2, CreditCard, ImageUp, Palette, Percent, ReceiptText, Save, ShieldCheck } from "lucide-react";
import type { CafeSettings } from "@cafe/shared-types";
import { toast } from "sonner";
import { ReceiptDocument } from "@/components/sales/ReceiptDocument";
import { Button } from "@/components/ui/button";
import { isDemoMode } from "@/lib/demo-mode";
import { Card } from "@/components/ui/card";
import { PageErrorState, SectionCardSkeleton } from "@/components/ui/page-states";
import { useCafeSettings } from "@/hooks/use-cafe-settings";
import { DEFAULT_CAFE_SETTINGS, formatOrderChannelLabel, normalizeCafeSettingsInput, validateCafeSettings } from "@/lib/cafe-settings";
import { createSampleReceiptData } from "@/lib/receipt";
import { apiClient } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth-store";

function Toggle({
  checked,
  label,
  onChange
}: {
  checked: boolean;
  label: string;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-well px-4 py-3">
      <span className="text-sm font-medium text-ink-soft">{label}</span>
      <input checked={checked} onChange={(event) => onChange(event.target.checked)} type="checkbox" className="h-5 w-5 " />
    </label>
  );
}

function Field({
  label,
  helper,
  children,
  className = ""
}: {
  label: string;
  helper?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`space-y-2 ${className}`}>
      <span className="text-sm font-medium text-ink-soft">{label}</span>
      {children}
      {helper ? <p className="text-xs text-ink-mute">{helper}</p> : null}
    </label>
  );
}

function Section({
  icon: Icon,
  title,
  children
}: {
  icon: typeof Building2;
  title: string;
  children: ReactNode;
}) {
  return (
    <Card className="border-line bg-panel p-5">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-2xl bg-tint p-3 text-crema">
          <Icon className="h-5 w-5" />
        </div>
        <h2 className="text-xl font-semibold text-ink">{title}</h2>
      </div>
      {children}
    </Card>
  );
}

export function SettingsPage() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const settingsQuery = useCafeSettings();
  const [settings, setSettings] = useState<CafeSettings>(DEFAULT_CAFE_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (settingsQuery.data && !hydrated) {
      setSettings(settingsQuery.data);
      setHydrated(true);
    }
  }, [hydrated, settingsQuery.data]);

  const setValue = <Key extends keyof CafeSettings>(key: Key, value: CafeSettings[Key]) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  const saveMutation = useMutation({
    mutationFn: (values: CafeSettings) => apiClient.saveBusinessSettings(values),
    onSuccess: (savedSettings) => {
      setSettings(savedSettings);
      void queryClient.invalidateQueries({ queryKey: ["settings"] });
      toast.success("Receipt and business settings saved.");
    },
    onError: (error) => {
      toast.error(error.message);
    }
  });

  const validationError = useMemo(() => validateCafeSettings(settings), [settings]);
  const previewOrder = useMemo(() => createSampleReceiptData(settings, user?.name ?? "Cafe Cashier"), [settings, user?.name]);

  const handleLogoUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file for the logo.");
      return;
    }

    if (file.size > 1_000_000) {
      toast.error("Keep the logo under 1 MB for fast receipts and reports.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      setValue("logoUrl", result);
      toast.success("Logo updated in the form. Save to apply it everywhere.");
    };
    reader.onerror = () => {
      toast.error("The logo could not be read.");
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (event: FormEvent) => {
    event.preventDefault();

    if (validationError) {
      toast.error(validationError);
      return;
    }

    saveMutation.mutate(normalizeCafeSettingsInput(settings));
  };

  if (settingsQuery.isLoading && !hydrated) {
    return <SectionCardSkeleton rows={5} />;
  }

  return (
    <form className="space-y-6" onSubmit={handleSave}>
      <section className="flex flex-col gap-4 rounded-xl border border-line bg-panel p-5 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="font-display text-3xl text-ink">Cafe Configuration</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-soft">
            Save the branding, receipt, and POS rules that should be reused across receipts, reports, and print layouts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {settingsQuery.isError ? (
            <span className="rounded-full bg-danger-soft px-3 py-2 text-xs font-semibold text-danger">
              Using fallback settings
            </span>
          ) : null}
          <Button type="submit" disabled={Boolean(validationError) || saveMutation.isPending}>
            <Save className="mr-2 h-4 w-4" />
            {saveMutation.isPending ? "Saving..." : "Save settings"}
          </Button>
        </div>
      </section>

      {settingsQuery.isError ? (
        <PageErrorState
          title="Using fallback settings"
          message={`${settingsQuery.error.message} The form is still available with safe fallback values, but the latest business settings could not be loaded from Supabase.`}
          onRetry={() => void settingsQuery.refetch()}
        />
      ) : null}

      <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid gap-6 xl:grid-cols-2">
          <Section icon={Building2} title="Cafe Profile">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Store name">
                <input value={settings.storeName} onChange={(event) => setValue("storeName", event.target.value)} className="h-11 w-full rounded-2xl px-3" />
              </Field>
              <Field label="Branch / location">
                <input value={settings.branchName} onChange={(event) => setValue("branchName", event.target.value)} className="h-11 w-full rounded-2xl px-3" />
              </Field>
              <Field label="Contact number">
                <input value={settings.contactNumber} onChange={(event) => setValue("contactNumber", event.target.value)} className="h-11 w-full rounded-2xl px-3" />
              </Field>
              <Field label="Email">
                <input value={settings.email} onChange={(event) => setValue("email", event.target.value)} className="h-11 w-full rounded-2xl px-3" />
              </Field>
              <Field label="Address" className="md:col-span-2">
                <textarea value={settings.address} onChange={(event) => setValue("address", event.target.value)} rows={3} className="w-full rounded-2xl px-3 py-2" />
              </Field>
              <Field label="Business / tax info" className="md:col-span-2">
                <input value={settings.businessInfo} onChange={(event) => setValue("businessInfo", event.target.value)} className="h-11 w-full rounded-2xl px-3" />
              </Field>
            </div>
          </Section>

          <Section icon={ReceiptText} title="Receipt Settings">
            <div className="grid gap-4">
              <Field label="Receipt header">
                <input value={settings.receiptHeader} onChange={(event) => setValue("receiptHeader", event.target.value)} className="h-11 w-full rounded-2xl px-3" />
              </Field>
              <Field label="Receipt footer">
                <input value={settings.receiptFooter} onChange={(event) => setValue("receiptFooter", event.target.value)} className="h-11 w-full rounded-2xl px-3" />
              </Field>
              <Field label="Receipt notes" helper="This appears near the bottom of printed and on-screen receipts.">
                <textarea value={settings.receiptNotes} onChange={(event) => setValue("receiptNotes", event.target.value)} rows={3} className="w-full rounded-2xl px-3 py-2" />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Toggle checked={settings.showLogo} label="Show logo" onChange={(value) => setValue("showLogo", value)} />
                <Toggle checked={settings.showCashierName} label="Show cashier name" onChange={(value) => setValue("showCashierName", value)} />
                <Toggle checked={settings.showOrderNumber} label="Show order number" onChange={(value) => setValue("showOrderNumber", value)} />
                <Toggle checked={settings.showQueueNumber} label="Show queue number" onChange={(value) => setValue("showQueueNumber", value)} />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Tax label">
                  <input value={settings.taxLabel} onChange={(event) => setValue("taxLabel", event.target.value)} className="h-11 w-full rounded-2xl px-3" />
                </Field>
                <Field label="Tax rate">
                  <input type="number" min={0} max={100} step="0.01" value={settings.taxRate} onChange={(event) => setValue("taxRate", Number(event.target.value))} className="h-11 w-full rounded-2xl px-3" />
                </Field>
                <Field label="Currency">
                  <input value={settings.currency} onChange={(event) => setValue("currency", event.target.value)} className="h-11 w-full rounded-2xl px-3 uppercase" />
                </Field>
              </div>
            </div>
          </Section>

          <Section icon={CreditCard} title="POS Preferences">
            <div className="grid gap-4">
              <Field label="Default order type">
                <select
                  value={settings.defaultOrderType}
                  onChange={(event) => setValue("defaultOrderType", event.target.value as CafeSettings["defaultOrderType"])}
                  className="h-11 w-full rounded-2xl px-3"
                >
                  {(["dine_in", "takeout", "delivery"] as const).map((value) => (
                    <option key={value} value={value}>
                      {formatOrderChannelLabel(value)}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Toggle checked={settings.stockWarning} label="Stock warning" onChange={(value) => setValue("stockWarning", value)} />
                <Toggle checked={settings.requirePaymentReference} label="Require digital reference" onChange={(value) => setValue("requirePaymentReference", value)} />
                <Toggle checked={settings.autoPrintReceipt} label="Auto-print receipt" onChange={(value) => setValue("autoPrintReceipt", value)} />
              </div>
              <Field label="Low stock threshold">
                <input type="number" min={0} value={settings.lowStockThreshold} onChange={(event) => setValue("lowStockThreshold", Number(event.target.value))} className="h-11 w-full rounded-2xl px-3" />
              </Field>
            </div>
          </Section>

          <Section icon={Percent} title="Discount Settings">
            <div className="grid gap-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Toggle checked={settings.seniorDiscount} label="Senior Citizen discount" onChange={(value) => setValue("seniorDiscount", value)} />
                <Toggle checked={settings.pwdDiscount} label="PWD discount" onChange={(value) => setValue("pwdDiscount", value)} />
                <Toggle checked={settings.promoCodes} label="Allow promo codes" onChange={(value) => setValue("promoCodes", value)} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Default discount %">
                  <input type="number" min={0} max={100} step="0.01" value={settings.defaultDiscountPercent} onChange={(event) => setValue("defaultDiscountPercent", Number(event.target.value))} className="h-11 w-full rounded-2xl px-3" />
                </Field>
                <Field label="Manual discount roles">
                  <input value={settings.manualDiscountRoles} onChange={(event) => setValue("manualDiscountRoles", event.target.value)} className="h-11 w-full rounded-2xl px-3" />
                </Field>
              </div>
            </div>
          </Section>

          <Section icon={Palette} title="Appearance / Branding">
            <div className="grid gap-4">
              <Field label="Logo image URL" helper="Use an HTTPS URL, a local path, or upload a small image below.">
                <input value={settings.logoUrl ?? ""} onChange={(event) => setValue("logoUrl", event.target.value)} className="h-11 w-full rounded-2xl px-3" placeholder="https://example.com/logo.png" />
              </Field>
              <Field label="Upload logo" helper="Uploaded logos are stored as an image data URL for now.">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex h-11 cursor-pointer items-center justify-center rounded-2xl border border-line bg-tint px-4 text-sm font-semibold text-ink-soft transition hover:bg-tint">
                    <ImageUp className="mr-2 h-4 w-4" />
                    Choose image
                    <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                  </label>
                  {settings.logoUrl ? (
                    <button type="button" className="text-sm font-semibold text-danger" onClick={() => setValue("logoUrl", "")}>
                      Remove custom logo
                    </button>
                  ) : null}
                </div>
              </Field>
              <Toggle checked={settings.compactMode} label="Compact mode preference" onChange={(value) => setValue("compactMode", value)} />
            </div>
          </Section>

          <Section icon={ShieldCheck} title="Account / System Info">
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Current role", user?.role ?? "Not signed in"],
                ["Current email", user?.email ?? "No user email"],
                ["App version", "0.1.0"],
                ["Settings source", settingsQuery.isError ? "Fallback defaults" : isDemoMode() ? "Demo data" : "Supabase"]
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-line bg-well p-4">
                  <div className="text-sm text-ink-soft">{label}</div>
                  <div className="mt-2 break-words text-sm font-semibold text-ink">{value}</div>
                </div>
              ))}
            </div>
          </Section>
        </div>

        <aside className="2xl:sticky 2xl:top-28 2xl:self-start">
          <Card className="border-line bg-panel p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-tint p-3 text-crema">
                <BadgeCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-ink">Receipt</h2>
              </div>
            </div>

            <div className="mt-5">
              <ReceiptDocument order={previewOrder} settings={settings} />
            </div>

            <div className="mt-4 rounded-2xl border border-line bg-well p-4 text-sm text-ink-soft">
              The saved settings from this page are reused for the receipt preview, new order receipts, report exports, and print layouts.
            </div>
          </Card>
        </aside>
      </div>
    </form>
  );
}
