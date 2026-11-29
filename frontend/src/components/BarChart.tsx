import { useState } from 'react'
import { formatAmount } from '@/components/Amount'

export interface BarSeries {
  key: string
  label: string
  color: string
}

export interface BarChartPoint {
  label: string
  values: Record<string, number>
}

const TICKS = 5

function niceMax(value: number): number {
  const rough = value / TICKS
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].find((m) => m * magnitude >= rough)! * magnitude
  return step * TICKS
}

/** Hand-rolled grouped bar chart in the theme's own colours - pill bars with a
 * soft vertical gradient over a light y-axis grid. HTML, not SVG, so the bars
 * stay perfectly round at any width. */
export function BarChart({ data, series }: { data: BarChartPoint[]; series: BarSeries[] }) {
  const [active, setActive] = useState<number | null>(null)
  const max = niceMax(Math.max(TICKS, ...data.flatMap((d) => series.map((s) => d.values[s.key] ?? 0))))
  const ticks = Array.from({ length: TICKS + 1 }, (_, i) => (max / TICKS) * (TICKS - i))
  const bandWidth = 100 / Math.max(data.length, 1)
  // At most ~7 date labels, so a 30-day range stays readable.
  const labelStep = Math.ceil(data.length / 7)
  const dense = data.length > 10

  return (
    <div className="relative">
      <div className="flex h-48">
        <div className="relative w-10 shrink-0 text-caption text-text-secondary tabular-nums">
          {ticks.map((t, i) => (
            <span key={t} className="absolute right-2 -translate-y-1/2 leading-none" style={{ top: `${(i / TICKS) * 100}%` }}>
              {Math.round(t)}
            </span>
          ))}
        </div>
        <div className="relative flex flex-1 border-b border-text-muted/60">
          {ticks.slice(0, -1).map((t, i) => (
            <span key={t} className="absolute inset-x-0 border-t border-rule" style={{ top: `${(i / TICKS) * 100}%` }} aria-hidden />
          ))}
          {data.map((point, i) => (
            <div
              key={point.label}
              tabIndex={0}
              role="img"
              aria-label={`${point.label}: ${series.map((s) => `${s.label} ${formatAmount(point.values[s.key] ?? 0)}`).join(', ')}`}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive((a) => (a === i ? null : a))}
              onFocus={() => setActive(i)}
              onBlur={() => setActive((a) => (a === i ? null : a))}
              className={`relative flex min-w-0 flex-1 items-end justify-center outline-none ${dense ? 'gap-px px-px' : 'gap-1 px-1'}`}
            >
              {series.map((s) => {
                const value = point.values[s.key] ?? 0
                return (
                  <span
                    key={s.key}
                    className="w-full max-w-10 rounded-full transition-[height] duration-(--motion-slow)"
                    style={{
                      height: `${(value / max) * 100}%`,
                      background: `linear-gradient(to bottom, color-mix(in oklab, ${s.color} 80%, white), color-mix(in oklab, ${s.color} 80%, black))`,
                    }}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="flex pl-10">
        {data.map((point, i) => (
          <span key={point.label} style={{ width: `${bandWidth}%` }} className="min-w-0 shrink-0 pt-1 text-center text-caption whitespace-nowrap text-text-secondary">
            {i % labelStep === 0 ? point.label : ''}
          </span>
        ))}
      </div>

      {active !== null && (
        <div
          className="pointer-events-none absolute top-0 flex -translate-x-1/2 flex-col gap-0.5 rounded-(--radius-control) border border-rule bg-surface px-2 py-1.5 text-caption shadow-[var(--shadow-elevated)]"
          style={{ left: `calc(2.5rem + (100% - 2.5rem) * ${(active + 0.5) / data.length})` }}
        >
          <span className="font-medium text-text">{data[active].label}</span>
          {series.map((s) => (
            <span key={s.key} style={{ color: s.color }}>
              {s.label}: {formatAmount(data[active].values[s.key] ?? 0)}
            </span>
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-4 text-caption text-text-secondary">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-full" style={{ backgroundColor: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  )
}
