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

const HEIGHT = 160

/** A plain, hand-rolled grouped bar chart in the theme's own colours — no
 * chart library styling, per the "ledger paper and haldi" visual rules.
 * Labels are rendered as HTML, not SVG <text>, since preserveAspectRatio
 * "none" (needed so bars fill a wide, short box) stretches text glyphs. */
export function BarChart({ data, series }: { data: BarChartPoint[]; series: BarSeries[] }) {
  const [active, setActive] = useState<number | null>(null)
  const maxValue = Math.max(1, ...data.flatMap((d) => series.map((s) => d.values[s.key] ?? 0)))
  const bandWidth = 100 / Math.max(data.length, 1)
  const barGap = 1
  const barWidth = (bandWidth - barGap * 2) / series.length

  return (
    <div className="relative">
      <svg viewBox={`0 0 100 ${HEIGHT}`} preserveAspectRatio="none" className="h-40 w-full overflow-visible">
        <line x1="0" y1={HEIGHT - 1} x2="100" y2={HEIGHT - 1} stroke="var(--color-rule)" strokeWidth="0.5" />
        {data.map((point, i) => {
          const bandX = i * bandWidth
          return (
            <g key={point.label}>
              {series.map((s, j) => {
                const value = point.values[s.key] ?? 0
                const barHeight = (value / maxValue) * (HEIGHT - 8)
                const x = bandX + barGap + j * barWidth
                const y = HEIGHT - 1 - barHeight
                return <rect key={s.key} x={x} y={y} width={Math.max(barWidth - barGap, 0.5)} height={barHeight} fill={s.color} />
              })}
              <rect
                x={bandX}
                y={0}
                width={bandWidth}
                height={HEIGHT}
                fill="transparent"
                tabIndex={0}
                role="img"
                aria-label={`${point.label}: ${series.map((s) => `${s.label} ${formatAmount(point.values[s.key] ?? 0)}`).join(', ')}`}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive((a) => (a === i ? null : a))}
                onFocus={() => setActive(i)}
                onBlur={() => setActive((a) => (a === i ? null : a))}
                className="cursor-default outline-none"
              />
            </g>
          )
        })}
      </svg>

      <div className="flex">
        {data.map((point) => (
          <span
            key={point.label}
            style={{ width: `${bandWidth}%` }}
            className="truncate text-center text-caption text-text-muted"
          >
            {point.label}
          </span>
        ))}
      </div>

      {active !== null && (
        <div
          className="pointer-events-none absolute top-0 flex -translate-x-1/2 flex-col gap-0.5 rounded-(--radius-control) border border-rule bg-surface px-2 py-1.5 text-caption shadow-none"
          style={{ left: `${(active + 0.5) * bandWidth}%` }}
        >
          <span className="font-medium text-text">{data[active].label}</span>
          {series.map((s) => (
            <span key={s.key} style={{ color: s.color }}>
              {s.label}: {formatAmount(data[active].values[s.key] ?? 0)}
            </span>
          ))}
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-3 text-caption text-text-secondary">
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
