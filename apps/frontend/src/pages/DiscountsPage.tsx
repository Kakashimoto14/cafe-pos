import { useDeferredValue, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { BadgePercent, PlusCircle, Search, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { AppRole, DiscountFormValues } from "@cafe/shared-types";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { PaginationControls, PageEmptyState, PageErrorState, SectionCardSkeleton } from "@/components/ui/page-states";
import { appQueryOptions } from "@/lib/app-queries";
import { apiClient } from "@/services/api-client";

const discountSchema = z.object({
  id: z.string().optional(),
  code: z.string().min(2, "Code is required."),
  name: z.string().min(2, "Name is required."),
  scope: z.enum(["senior", "pwd", "promo", "manual"]),
  valueType: z.enum(["fixed", "percent"]),
  valueAmount: z.coerce.number().min(0.01, "Value must be greater than zero."),
  description: z.string().min(4, "Add a short description."),
  allowedRoles: z.array(z.enum(["admin", "manager", "cashier"])).min(1, "Select at least one role."),
  isActive: z.boolean(),
  expiresAt: z.string()
});

const roleOptions: AppRole[] = ["admin", "manager", "cashier"];

const emptyDiscount: DiscountFormValues = {
  code: "",
  name: "",
  scope: "promo",
  valueType: "percent",
  valueAmount: 10,
  description: "",
  allowedRoles: ["admin", "manager", "cashier"],
  isActive: true,
  expiresAt: ""
};

export function DiscountsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [editorOpen, setEditorOpen] = useState(false);
  const limit = 12;

  useEffect(() => {
    setPage(1);
  }, [deferredQuery]);

  const discountsQuery = useQuery(
    appQueryOptions.discounts({
      page,
      limit,
      search: deferredQuery.trim() || undefined,
      activeOnly: false
    })
  );

  const discountForm = useForm<DiscountFormValues>({
    resolver: zodResolver(discountSchema),
    defaultValues: emptyDiscount
  });

  const saveMutation = useMutation({
    mutationFn: (values: DiscountFormValues) => apiClient.saveDiscount(values),
    onSuccess: () => {
      toast.success("Discount saved.");
      setEditorOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["discounts"] });
    },
    onError: (error) => toast.error(error.message)
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => apiClient.toggleDiscount(id, isActive),
    onSuccess: () => {
      toast.success("Discount status updated.");
      void queryClient.invalidateQueries({ queryKey: ["discounts"] });
    },
    onError: (error) => toast.error(error.message)
  });

  useEffect(() => {
    if (!editorOpen) {
      discountForm.reset(emptyDiscount);
    }
  }, [discountForm, editorOpen]);

  const discounts = discountsQuery.data?.data ?? [];

  if (discountsQuery.isLoading && discounts.length === 0) {
    return <SectionCardSkeleton rows={4} />;
  }

  if (discountsQuery.isError) {
    return <PageErrorState title="Discounts unavailable" message={discountsQuery.error.message} onRetry={() => void discountsQuery.refetch()} />;
  }

  return (
    <div className="space-y-6">
      <section>
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <h1 className="font-display text-3xl text-ink">Discounts</h1>
          </div>
          <Button
            onClick={() => {
              discountForm.reset(emptyDiscount);
              setEditorOpen(true);
            }}
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            New discount
          </Button>
        </div>
      </section>

      <Card className="field-bare flex items-center gap-3 border-line bg-panel px-4 py-3">
        <Search className="h-5 w-5 text-ink-mute" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search discount code, name, or description"
          className="w-full border-0 bg-transparent p-0 text-sm outline-none"
        />
        {query ? (
          <button type="button" onClick={() => setQuery("")} className="rounded-full p-1 text-ink-mute hover:bg-tint">
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </Card>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {discountsQuery.isFetching && discounts.length > 0 ? <div className="col-span-full text-sm text-ink-mute">Refreshing discount rules...</div> : null}
        {discounts.length === 0 ? (
          <div className="col-span-full">
            <PageEmptyState
              icon={<BadgePercent className="h-8 w-8" />}
              title="No discounts found"
              description={
                deferredQuery.trim()
                  ? "Try another discount code, rule name, or description."
                  : "Create your first discount to make promos and manual adjustments available at checkout."
              }
            />
          </div>
        ) : null}
        {discounts.map((discount) => (
          <Card key={discount.id} className="border-line bg-panel p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm text-ink-soft">{discount.scope}</div>
                <h2 className="mt-2 text-xl font-semibold text-ink">{discount.name}</h2>
                <p className="mt-1 text-sm text-ink-soft">{discount.code}</p>
              </div>
            </div>

            <p className="mt-4 text-sm leading-6 text-ink-soft">{discount.description}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full border border-line px-3 py-1 text-sm font-medium text-ink-soft">
                {discount.valueType === "percent" ? `${discount.valueAmount}% off` : `PHP ${discount.valueAmount.toFixed(2)} off`}
              </span>
              <span className={`rounded-full px-3 py-1 text-sm font-medium ${discount.isActive ? "bg-tint text-crema" : "bg-tint text-ink-soft"}`}>
                {discount.isActive ? "Active" : "Inactive"}
              </span>
            </div>

            <div className="mt-4 text-sm text-ink-soft">Roles: {discount.allowedRoles.join(", ")}</div>
            {discount.expiresAt ? <div className="mt-2 text-sm text-ink-soft">Expires {new Date(discount.expiresAt).toLocaleDateString("en-PH")}</div> : null}

            <div className="mt-5 flex gap-2">
              <Button
                type="button"
                variant="secondary"
                className="flex-1"
                onClick={() => {
                  discountForm.reset({
                    id: discount.id,
                    code: discount.code,
                    name: discount.name,
                    scope: discount.scope,
                    valueType: discount.valueType,
                    valueAmount: discount.valueAmount,
                    description: discount.description,
                    allowedRoles: discount.allowedRoles,
                    isActive: discount.isActive,
                    expiresAt: discount.expiresAt ? discount.expiresAt.slice(0, 10) : ""
                  });
                  setEditorOpen(true);
                }}
              >
                Edit
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="flex-1 border border-line bg-panel"
                onClick={() => toggleMutation.mutate({ id: discount.id, isActive: !discount.isActive })}
              >
                {discount.isActive ? "Disable" : "Enable"}
              </Button>
            </div>
          </Card>
        ))}
      </section>

      <PaginationControls
        page={discountsQuery.data?.meta.page ?? page}
        totalPages={discountsQuery.data?.meta.totalPages ?? 0}
        label={discountsQuery.data ? `${discountsQuery.data.meta.total} total discounts` : undefined}
        onPageChange={setPage}
      />

      {editorOpen ? (
        <Modal title="Discount" onClose={() => setEditorOpen(false)}>
          <Card className="max-h-[90vh] w-full max-w-2xl overflow-auto border-line bg-panel p-6 md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-ink">
                  {discountForm.getValues("id") ? "Update discount" : "Create discount"}
                </h2>
              </div>
              <button type="button" className="text-sm font-medium text-ink-soft" onClick={() => setEditorOpen(false)}>
                Close
              </button>
            </div>

            <form className="mt-6 grid gap-4 md:grid-cols-2" onSubmit={discountForm.handleSubmit((values) => saveMutation.mutate(values))}>
              <label className="space-y-2">
                <span className="text-sm font-medium text-ink-soft">Code</span>
                <input {...discountForm.register("code")} className="h-11 w-full rounded-2xl px-3" />
                {discountForm.formState.errors.code ? <p className="text-sm text-danger">{discountForm.formState.errors.code.message}</p> : null}
              </label>

              <label className="space-y-2">
                <span className="text-sm font-medium text-ink-soft">Name</span>
                <input {...discountForm.register("name")} className="h-11 w-full rounded-2xl px-3" />
                {discountForm.formState.errors.name ? <p className="text-sm text-danger">{discountForm.formState.errors.name.message}</p> : null}
              </label>

              <label className="space-y-2">
                <span className="text-sm font-medium text-ink-soft">Scope</span>
                <select {...discountForm.register("scope")} className="h-11 w-full rounded-2xl px-3">
                  <option value="promo">Promo</option>
                  <option value="senior">Senior Citizen</option>
                  <option value="pwd">PWD</option>
                  <option value="manual">Manual</option>
                </select>
              </label>

              <label className="space-y-2">
                <span className="text-sm font-medium text-ink-soft">Value type</span>
                <select {...discountForm.register("valueType")} className="h-11 w-full rounded-2xl px-3">
                  <option value="percent">Percent</option>
                  <option value="fixed">Fixed amount</option>
                </select>
              </label>

              <label className="space-y-2">
                <span className="text-sm font-medium text-ink-soft">Value</span>
                <input type="number" step="0.01" {...discountForm.register("valueAmount")} className="h-11 w-full rounded-2xl px-3" />
                {discountForm.formState.errors.valueAmount ? (
                  <p className="text-sm text-danger">{discountForm.formState.errors.valueAmount.message}</p>
                ) : null}
              </label>

              <label className="space-y-2">
                <span className="text-sm font-medium text-ink-soft">Expires on</span>
                <input type="date" {...discountForm.register("expiresAt")} className="h-11 w-full rounded-2xl px-3" />
              </label>

              <label className="space-y-2 md:col-span-2">
                <span className="text-sm font-medium text-ink-soft">Description</span>
                <textarea {...discountForm.register("description")} rows={4} className="w-full rounded-2xl px-3 py-2" />
                {discountForm.formState.errors.description ? (
                  <p className="text-sm text-danger">{discountForm.formState.errors.description.message}</p>
                ) : null}
              </label>

              <div className="space-y-2 md:col-span-2">
                <span className="text-sm font-medium text-ink-soft">Allowed roles</span>
                <div className="flex flex-wrap gap-2">
                  {roleOptions.map((role) => {
                    const selected = discountForm.watch("allowedRoles").includes(role);

                    return (
                      <button
                        key={role}
                        type="button"
                        className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                          selected ? "bg-crema text-crema-ink" : "border border-line bg-panel text-ink-soft"
                        }`}
                        onClick={() => {
                          const current = discountForm.getValues("allowedRoles");
                          const next = selected ? current.filter((item) => item !== role) : [...current, role];
                          discountForm.setValue("allowedRoles", next, { shouldValidate: true });
                        }}
                      >
                        {role}
                      </button>
                    );
                  })}
                </div>
                {discountForm.formState.errors.allowedRoles ? (
                  <p className="text-sm text-danger">{discountForm.formState.errors.allowedRoles.message}</p>
                ) : null}
              </div>

              <label className="flex items-center gap-3 md:col-span-2">
                <input type="checkbox" {...discountForm.register("isActive")} className="h-4 w-4 rounded border-line-strong" />
                <span className="text-sm text-ink-soft">This discount is available at checkout.</span>
              </label>

              <div className="flex gap-3 md:col-span-2">
                <Button type="submit" disabled={saveMutation.isPending}>
                  {saveMutation.isPending ? "Saving..." : "Save discount"}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setEditorOpen(false)}>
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
