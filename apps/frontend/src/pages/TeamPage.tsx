import { useDeferredValue, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, ShieldCheck, UserCog, UserPlus, Users2, X } from "lucide-react";
import type { AppRole } from "@cafe/shared-types";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { PaginationControls, PageEmptyState, PageErrorState, SectionCardSkeleton } from "@/components/ui/page-states";
import { appQueryOptions } from "@/lib/app-queries";
import { apiClient } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth-store";

const roles: AppRole[] = ["admin", "manager", "cashier"];

export function TeamPage() {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((state) => state.user);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [newUser, setNewUser] = useState({ fullName: "", email: "", role: "cashier" as AppRole, temporaryPassword: "" });
  const limit = 10;

  useEffect(() => {
    setPage(1);
  }, [deferredQuery]);

  const teamQuery = useQuery(
    appQueryOptions.team({
      page,
      limit,
      search: deferredQuery.trim() || undefined
    })
  );

  const updateMutation = useMutation({
    mutationFn: ({ id, role, isActive }: { id: string; role?: AppRole; isActive?: boolean }) =>
      apiClient.updateProfile(id, { role, isActive }),
    onSuccess: () => {
      toast.success("Team access updated.");
      void queryClient.invalidateQueries({ queryKey: ["team"] });
    },
    onError: (error) => toast.error(error.message)
  });

  const createUserMutation = useMutation({
    mutationFn: () => apiClient.createUser(newUser),
    onSuccess: () => {
      toast.success("User created.");
      setAddUserOpen(false);
      setNewUser({ fullName: "", email: "", role: "cashier", temporaryPassword: "" });
      void queryClient.invalidateQueries({ queryKey: ["team"] });
    },
    onError: (error) => toast.error(error.message)
  });

  const profiles = teamQuery.data?.data ?? [];

  if (teamQuery.isLoading && profiles.length === 0) {
    return <SectionCardSkeleton rows={4} />;
  }

  if (teamQuery.isError) {
    return <PageErrorState title="Team unavailable" message={teamQuery.error.message} onRetry={() => void teamQuery.refetch()} />;
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-3xl text-ink">Team</h1>
        </div>
        {currentUser?.role === "admin" ? (
          <Button type="button" onClick={() => setAddUserOpen(true)}>
            <UserPlus className="mr-2 h-4 w-4" />
            Add user
          </Button>
        ) : null}
      </section>

      <Card className="field-bare flex items-center gap-3 border-line bg-panel px-4 py-3">
        <Search className="h-5 w-5 text-ink-mute" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search name, email, or role"
          className="w-full border-0 bg-transparent p-0 text-sm outline-none"
        />
        {query ? (
          <button type="button" onClick={() => setQuery("")} className="rounded-full p-1 text-ink-mute hover:bg-tint">
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </Card>

      {teamQuery.isFetching && profiles.length > 0 ? <div className="text-sm text-ink-mute">Refreshing operator accounts...</div> : null}

      {profiles.length === 0 ? (
        <PageEmptyState
          icon={<Users2 className="h-8 w-8" />}
          title="No team members found"
          description={deferredQuery.trim() ? "Try another name, email, or role." : "Create a staff account to manage operator access from this screen."}
        />
      ) : null}

      <div className="grid gap-4">
        {profiles.map((profile) => (
          <Card key={profile.id} className="border-line bg-panel p-5">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <div className="flex items-center gap-2 text-sm capitalize text-ink-soft">
                  <ShieldCheck className="h-4 w-4" />
                  {profile.role}
                </div>
                <h2 className="mt-2 text-xl font-semibold text-ink">{profile.name}</h2>
                <p className="mt-1 text-sm text-ink-soft">{profile.email}</p>
              </div>

              <div className="flex flex-col gap-3 xl:items-end">
                <div className="flex flex-wrap gap-2">
                  {roles.map((role) => (
                    <button
                      key={role}
                      type="button"
                      disabled={updateMutation.isPending}
                      onClick={() => updateMutation.mutate({ id: profile.id, role })}
                      aria-pressed={profile.role === role}
                      className={`rounded-lg px-3 py-2 capitalize text-sm font-medium transition ${
                        profile.role === role ? "bg-crema text-crema-ink" : "bg-tint text-ink-soft hover:bg-tint"
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={updateMutation.isPending}
                  onClick={() =>
                    updateMutation.mutate({
                      id: profile.id,
                      isActive: !profile.isActive
                    })
                  }
                  className={buttonVariants({ variant: profile.isActive ? "ghost" : "secondary" })}
                >
                  <UserCog className="mr-2 inline h-4 w-4" />
                  {profile.isActive ? "Deactivate account" : "Reactivate account"}
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <PaginationControls
        page={teamQuery.data?.meta.page ?? page}
        totalPages={teamQuery.data?.meta.totalPages ?? 0}
        label={teamQuery.data ? `${teamQuery.data.meta.total} team members` : undefined}
        onPageChange={setPage}
      />

      {addUserOpen ? (
        <Modal title="Add user" onClose={() => setAddUserOpen(false)}>
          <Card className="w-full max-w-xl border-line bg-panel p-6 md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-ink">Add user</h2>
              </div>
              <button type="button" className="text-sm font-medium text-ink-soft" onClick={() => setAddUserOpen(false)}>
                Close
              </button>
            </div>

            <form
              className="mt-6 grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();

                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newUser.email)) {
                  toast.error("Enter a valid email address.");
                  return;
                }

                if (newUser.temporaryPassword.length < 8 || !/[A-Za-z]/.test(newUser.temporaryPassword) || !/\d/.test(newUser.temporaryPassword)) {
                  toast.error("Temporary password needs at least 8 characters, 1 letter, and 1 number.");
                  return;
                }

                createUserMutation.mutate();
              }}
            >
              <label className="space-y-2">
                <span className="text-sm font-medium text-ink-soft">Full name</span>
                <input
                  value={newUser.fullName}
                  onChange={(event) => setNewUser((state) => ({ ...state, fullName: event.target.value }))}
                  className="h-11 w-full rounded-2xl px-3"
                  required
                />
              </label>
              <label className="space-y-2">
                <span className="text-sm font-medium text-ink-soft">Email</span>
                <input
                  type="email"
                  value={newUser.email}
                  onChange={(event) => setNewUser((state) => ({ ...state, email: event.target.value }))}
                  className="h-11 w-full rounded-2xl px-3"
                  required
                />
              </label>
              <label className="space-y-2">
                <span className="text-sm font-medium text-ink-soft">Role</span>
                <select
                  value={newUser.role}
                  onChange={(event) => setNewUser((state) => ({ ...state, role: event.target.value as AppRole }))}
                  className="h-11 w-full rounded-2xl px-3"
                >
                  {roles.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-2">
                <span className="text-sm font-medium text-ink-soft">Temporary password</span>
                <input
                  type="password"
                  value={newUser.temporaryPassword}
                  onChange={(event) => setNewUser((state) => ({ ...state, temporaryPassword: event.target.value }))}
                  className="h-11 w-full rounded-2xl px-3"
                  required
                />
              </label>
              <div className="flex gap-3">
                <Button type="submit" disabled={createUserMutation.isPending}>
                  {createUserMutation.isPending ? "Creating..." : "Create user"}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setAddUserOpen(false)}>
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
