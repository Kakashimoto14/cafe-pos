import { useState } from "react";
import type { SalesSummary } from "@cafe/shared-types";
import { addDays, formatBusinessDay } from "@/lib/business-time";
import { formatMoney } from "@/lib/money";
import { cn } from "@/utils/cn";

type Bucket = { key: string; label: string; revenue: number; orders: number };

const MAX_DAILY_COLUMNS = 62;

/** One bucket per day including quiet days, or per week once daily columns would be too thin to read. */
export function buildRevenueBuckets(salesByDay: SalesSummary["salesByDay"], from: string, to: string): Bucket[] {
  const byDate = new Map(salesByDay.map((day) => [day.date, day]));
  const days: Bucket[] = [];

  for (let date = from; date <= to && days.length < 1100; date = addDays(date, 1)) {
    const day = byDate.get(date);
    days.push({ key: date, label: formatBusinessDay(date), revenue: day?.revenue ?? 0, orders: day?.orders ?? 0 });
  }

  if (days.length <= MAX_DAILY_COLUMNS) {
    return days;
  }

  const weeks: Bucket[] = [];
  for (let index = 0; index < days.length; index += 7) {
    const week = days.slice(index, index + 7);
    weeks.push({
      key: week[0].key,
      label: `${week[0].label} to ${week[week.length - 1].label}`,
      revenue: week.reduce((sum, day) => sum + day.revenue, 0),
      orders: week.reduce((sum, day) => sum + day.orders, 0)
    });
  }
  return weeks;
}

function niceCeiling(value: number) {
  if (value <= 0) {
    return 1;
  }
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 4, 5, 8, 10].map((step) => step * magnitude).find((step) => step >= value) ?? value;
}

type RevenueColumnsProps = {
  salesByDay: SalesSummary["salesByDay"];
  from: string;
  to: string;
  currency?: string;
  className?: string;
};

export function RevenueColumns({ salesByDay, from, to, currency, className }: RevenueColumnsProps) {
  const [active, setActive] = useState<number | null>(null);
  const buckets = buildRevenueBuckets(salesByDay, from, to);
  const top = niceCeiling(Math.max(...buckets.map((bucket) => bucket.revenue), 0));
  const compact = new Intl.NumberFormat("en-PH", { notation: "compact", maximumFractionDigits: 1 });
  const current = active === null ? null : buckets[active];

  if (buckets.length === 0) {
    return <p className="py-10 text-center text-ink-soft">Choose a start date that is before the end date.</p>;
  }

  return (
    <figure className={className}>
      <div className="relative h-52 pl-11">
        {[1, 0.5, 0].map((step) => (
          <div key={step} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${step * 100}%` }} aria-hidden="true">
            <span className="absolute -top-2.5 left-0 bg-panel pr-2 text-xs text-ink-mute">{step === 0 ? "0" : compact.format(top * step)}</span>
          </div>
        ))}
        <div className="relative flex h-full items-end" aria-hidden="true" onPointerLeave={() => setActive(null)}>
          {buckets.map((bucket, index) => (
            <div
              key={bucket.key}
              className="flex h-full min-w-0 flex-1 items-end justify-center px-px"
              onPointerEnter={() => setActive(index)}
              onPointerDown={() => setActive(index)}
            >
              <div
                className={cn("w-full max-w-6 rounded-t-[4px] transition-colors", active === null || active === index ? "bg-crema" : "bg-crema/45")}
                style={{ height: `${(bucket.revenue / top) * 100}%` }}
              />
            </div>
          ))}
        </div>
        {current && active !== null ? (
          <div
            className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-lg border border-line-strong bg-canvas px-3 py-2 text-sm"
            style={active < buckets.length / 2 ? { right: 0 } : { left: "2.75rem" }}
          >
            <div className="font-semibold">{formatMoney(current.revenue, currency)}</div>
            <div className="text-ink-soft">
              {current.label}, {current.orders} {current.orders === 1 ? "order" : "orders"}
            </div>
          </div>
        ) : null}
      </div>
      <div className="mt-2 flex justify-between pl-11 text-xs text-ink-mute" aria-hidden="true">
        <span>{formatBusinessDay(from)}</span>
        {buckets.length > 10 ? <span>{buckets[Math.floor(buckets.length / 2)].label.split(" to ")[0]}</span> : null}
        <span>{formatBusinessDay(to)}</span>
      </div>
      <table className="sr-only">
        <caption>Revenue by {buckets.length === salesByDay.length || buckets.length <= MAX_DAILY_COLUMNS ? "day" : "week"}</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Revenue</th>
            <th scope="col">Orders</th>
          </tr>
        </thead>
        <tbody>
          {buckets.map((bucket) => (
            <tr key={bucket.key}>
              <th scope="row">{bucket.label}</th>
              <td>{formatMoney(bucket.revenue, currency)}</td>
              <td>{bucket.orders}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
