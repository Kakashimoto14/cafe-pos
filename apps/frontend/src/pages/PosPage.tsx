import { useQuery } from "@tanstack/react-query";
import { CartPanel } from "@/components/pos/cart-panel";
import { ProductGrid } from "@/components/pos/product-grid";
import { PageErrorState } from "@/components/ui/page-states";
import { Skeleton } from "@/components/ui/skeleton";
import { apiClient } from "@/services/api-client";

export function PosPage() {
  const productsQuery = useQuery({
    queryKey: ["products", "active"],
    queryFn: async () => apiClient.products({ activeOnly: true })
  });

  const categoriesQuery = useQuery({
    queryKey: ["categories", "active"],
    queryFn: () => apiClient.categories({ activeOnly: true })
  });

  const failed = productsQuery.isError ? productsQuery : categoriesQuery.isError ? categoriesQuery : null;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_372px]">
      <h1 className="sr-only">Till</h1>
      {productsQuery.isLoading || categoriesQuery.isLoading ? (
        <div aria-busy="true">
          <Skeleton className="h-12 w-full" />
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-48 w-full" />
            ))}
          </div>
        </div>
      ) : failed ? (
        <PageErrorState title="The menu did not load" message={failed.error?.message ?? ""} onRetry={() => void failed.refetch()} />
      ) : (
        <ProductGrid products={productsQuery.data ?? []} categories={categoriesQuery.data ?? []} />
      )}
      <CartPanel />
    </div>
  );
}
