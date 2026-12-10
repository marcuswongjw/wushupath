import Link from "next/link";

export interface AdminTrafficData {
  today: { views: number; uniqueVisitors: number };
  last7d: { views: number; uniqueVisitors: number };
  last30d: { views: number; uniqueVisitors: number };
  allTime: { views: number; uniqueVisitors: number };
  daily: Array<{ day: string; views: number; uniqueVisitors: number }>;
  topPages: Array<{ path: string; views: number; uniqueVisitors: number }>;
  topReferrers: Array<{ host: string; views: number }>;
  devices: Array<{ device: string; views: number }>;
}

export function AdminTrafficStats({ data }: { data: AdminTrafficData }) {
  const maxDaily = Math.max(1, ...data.daily.map((d) => d.views));
  const totalDeviceViews = data.devices.reduce((s, d) => s + d.views, 0) || 1;

  return (
    <div className="mt-6 space-y-8">
      {/* Headline Traffic KPIs */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
            Site Visits &amp; Unique Visitors
          </h2>
          <p className="text-xs text-[var(--wp-color-slate)]">
            Privacy-friendly first-party analytics (no cookies or raw IPs
            stored; bots &amp; /admin excluded)
          </p>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            [
              "Today (SGT)",
              data.today.views,
              `${data.today.uniqueVisitors.toLocaleString()} unique`,
            ],
            [
              "Last 7 days",
              data.last7d.views,
              `${data.last7d.uniqueVisitors.toLocaleString()} unique`,
            ],
            [
              "Last 30 days",
              data.last30d.views,
              `${data.last30d.uniqueVisitors.toLocaleString()} unique`,
            ],
            [
              "All time",
              data.allTime.views,
              `${data.allTime.uniqueVisitors.toLocaleString()} unique`,
            ],
          ].map(([label, views, sub]) => (
            <div
              key={String(label)}
              className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-4 shadow-[var(--wp-shadow-sm)]"
            >
              <dt className="text-xs text-[var(--wp-color-slate)]">{label}</dt>
              <dd className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[var(--wp-color-ink)]">
                {Number(views).toLocaleString()}
              </dd>
              <p className="mt-0.5 text-xs font-medium tabular-nums text-[var(--wp-color-jade)]">
                {sub}
              </p>
            </div>
          ))}
        </dl>
      </section>

      {/* 14-day Daily Bar Chart */}
      <section className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-bold text-[var(--wp-color-ink)]">
            Daily Page Views (Last 14 Days · SGT)
          </h2>
          <span className="text-xs text-[var(--wp-color-slate)]">
            Hover bars for exact counts
          </span>
        </div>

        <div className="mt-5 flex h-40 items-end gap-1.5 sm:gap-2">
          {data.daily.map((d) => {
            const pct = Math.max(
              d.views > 0 ? 8 : 2,
              Math.round((d.views / maxDaily) * 100)
            );
            const shortDay = d.day.slice(5); // MM-DD
            return (
              <div
                key={d.day}
                className="flex flex-1 flex-col items-center gap-1.5"
                title={`${d.day}: ${d.views} views, ${d.uniqueVisitors} unique visitors`}
              >
                <span className="text-[10px] font-semibold tabular-nums text-[var(--wp-color-slate)]">
                  {d.views > 0 ? d.views : ""}
                </span>
                <div className="flex h-28 w-full items-end">
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full rounded-t-md transition-all ${
                      d.views > 0
                        ? "bg-[var(--wp-color-vermilion)]/85 hover:bg-[var(--wp-color-vermilion)]"
                        : "bg-[var(--wp-color-veil)]"
                    }`}
                  />
                </div>
                <span className="text-[10px] tabular-nums text-[var(--wp-color-slate)]">
                  {shortDay}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Top Pages + Referrers & Devices */}
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section>
          <h2 className="text-lg font-bold text-[var(--wp-color-ink)]">
            Most Visited Pages (Last 30 Days)
          </h2>
          {data.topPages.length === 0 ? (
            <div className="mt-3 rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-6 text-sm text-[var(--wp-color-slate)]">
              No visits recorded yet. Page views will start appearing here as
              soon as visitors browse WushuPath.
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] shadow-[var(--wp-shadow-sm)]">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--wp-color-veil)] bg-[var(--wp-color-canvas)]/70 text-xs text-[var(--wp-color-slate)]">
                    <th className="px-4 py-2.5 font-medium">Page</th>
                    <th className="py-2.5 text-right font-medium">Views</th>
                    <th className="px-4 py-2.5 text-right font-medium">
                      Unique
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--wp-color-veil)] tabular-nums">
                  {data.topPages.map((p) => (
                    <tr
                      key={p.path}
                      className="hover:bg-[var(--wp-color-canvas)]/50"
                    >
                      <td className="px-4 py-2.5">
                        <Link
                          href={p.path}
                          className="font-mono text-xs font-semibold text-[var(--wp-color-ink)] hover:text-[var(--wp-color-vermilion)] hover:underline"
                        >
                          {p.path}
                        </Link>
                      </td>
                      <td className="py-2.5 text-right text-xs font-bold text-[var(--wp-color-ink)]">
                        {p.views.toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs text-[var(--wp-color-slate)]">
                        {p.uniqueVisitors.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="space-y-6">
          <section className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]">
            <h2 className="text-base font-bold text-[var(--wp-color-ink)]">
              Traffic Sources (30d)
            </h2>
            {data.topReferrers.length === 0 ? (
              <p className="mt-2 text-xs text-[var(--wp-color-slate)]">
                No referrer data yet.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[var(--wp-color-veil)] text-xs">
                {data.topReferrers.map((r) => (
                  <li
                    key={r.host}
                    className="flex items-center justify-between py-2"
                  >
                    <span className="truncate pr-2 font-medium text-[var(--wp-color-ink)]">
                      {r.host}
                    </span>
                    <span className="font-semibold tabular-nums text-[var(--wp-color-slate)]">
                      {r.views.toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-[var(--wp-radius-lg)] border border-[var(--wp-color-veil)] bg-[var(--wp-color-card)] p-5 shadow-[var(--wp-shadow-sm)]">
            <h2 className="text-base font-bold text-[var(--wp-color-ink)]">
              Devices (30d)
            </h2>
            {data.devices.length === 0 ? (
              <p className="mt-2 text-xs text-[var(--wp-color-slate)]">
                No device data yet.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {data.devices.map((d) => {
                  const pct = Math.round((d.views / totalDeviceViews) * 100);
                  return (
                    <div key={d.device}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold capitalize text-[var(--wp-color-ink)]">
                          {d.device}
                        </span>
                        <span className="tabular-nums text-[var(--wp-color-slate)]">
                          {pct}% ({d.views.toLocaleString()})
                        </span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--wp-color-canvas)]">
                        <div
                          style={{ width: `${pct}%` }}
                          className="h-full rounded-full bg-[var(--wp-color-jade)]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      <p className="text-xs text-[var(--wp-color-slate)]">
        Looking for competition, athlete, and club database totals? Those now
        live on the public{" "}
        <Link
          href="/stats"
          className="font-semibold text-[var(--wp-color-jade)] underline"
        >
          WushuPath Stats page (/stats)
        </Link>
        .
      </p>
    </div>
  );
}
