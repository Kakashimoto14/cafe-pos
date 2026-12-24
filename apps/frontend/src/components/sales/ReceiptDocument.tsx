import type { CafeSettings, OrderListItem } from "@cafe/shared-types";
import { BrandLogo } from "@/components/branding/BrandLogo";
import { buildReceiptViewModel } from "@/lib/receipt";
import { cn } from "@/utils/cn";

type ReceiptDocumentProps = {
  order: OrderListItem;
  settings?: CafeSettings;
  className?: string;
};

export function ReceiptDocument({ order, settings, className }: ReceiptDocumentProps) {
  const receipt = buildReceiptViewModel({ order, settings });

  return (
    <article
      className={cn(
        "mx-auto w-full max-w-[360px] ticket-edge bg-paper p-6 pb-9 font-mono text-[13px] text-paper-ink print:max-w-[300px] print:p-0",
        className
      )}
    >
      {receipt.settings.showLogo ? (
        <div className="flex justify-center">
          <BrandLogo src={receipt.logoUrl} alt={`${receipt.settings.storeName} logo`} className="h-20 object-contain mix-blend-multiply" />
        </div>
      ) : null}

      <div className="mt-4 text-center">
        <div className="text-lg font-bold">{receipt.headerTitle}</div>
        <div className="mt-2 text-base">{receipt.settings.storeName}</div>
        {receipt.settings.branchName ? <div>{receipt.settings.branchName}</div> : null}
        <div className="mt-3 space-y-1 text-paper-soft">
          {receipt.contactLines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      </div>

      <div className="my-4 border-t border-dashed border-paper-line" />

      <div className="space-y-2">
        {receipt.metadataRows.map((row) => (
          <div key={`${row.label}-${row.value}`} className="flex items-start justify-between gap-3">
            <span className="text-paper-soft">{row.label}</span>
            <span
              className={cn(
                "text-right",
                row.emphasis === "highlight" && "font-semibold text-paper-ink",
                row.emphasis === "total" && "text-base font-bold"
              )}
            >
              {row.label === "Queue" ? `Queue No: ${row.value}` : row.value}
            </span>
          </div>
        ))}
      </div>

      <div className="my-4 border-t border-dashed border-paper-line" />

      <div className="space-y-3">
        {receipt.itemRows.length === 0 ? (
          <div className="text-center text-paper-soft">No items recorded on this receipt.</div>
        ) : (
          receipt.itemRows.map((item) => (
            <div key={item.id} className="grid grid-cols-[1fr_auto] gap-3">
              <div>
                <div className="font-medium">{item.productName}</div>
                <div className="text-paper-soft">{item.quantityLabel}</div>
                {item.addons.length > 0 ? (
                  <div className="mt-1 space-y-0.5 text-xs text-paper-soft">
                    {item.addons.map((addon) => (
                      <div key={addon}>
                        {addon}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="font-medium">{item.totalLabel}</div>
            </div>
          ))
        )}
      </div>

      <div className="my-4 border-t border-dashed border-paper-line" />

      <div className="space-y-2">
        {receipt.totalRows.map((row) => (
          <div key={`${row.label}-${row.value}`} className="flex items-center justify-between gap-3">
            <span className={cn("text-paper-soft", row.emphasis === "total" && "text-paper-ink")}>{row.label}</span>
            <span className={cn(row.emphasis === "total" && "text-base font-bold")}>{row.value}</span>
          </div>
        ))}
      </div>

      {receipt.orderNoteRows.length > 0 ? (
        <>
          <div className="my-4 border-t border-dashed border-paper-line" />
          <div className="space-y-2 text-paper-soft">
            {receipt.orderNoteRows.map((row) => (
              <div key={`${row.label}-${row.value}`}>
                <span className="text-paper-soft">{row.label}:</span> {row.value}
              </div>
            ))}
          </div>
        </>
      ) : null}

      <div className="my-4 border-t border-dashed border-paper-line" />

      <div className="space-y-2 text-center text-xs text-paper-soft">
        {receipt.footerLines.map((line, index) => (
          <div key={`${line}-${index}`} >
            {line}
          </div>
        ))}
      </div>
    </article>
  );
}
