import type { ReactNode, SVGProps } from 'react'

export type ItemCategory =
  | 'grains'
  | 'flour'
  | 'oil'
  | 'milk'
  | 'biscuits'
  | 'soap'
  | 'spices'
  | 'tea'
  | 'snacks'
  | 'other'

const SHARED = {
  stroke: 'currentColor',
  strokeWidth: 1.75,
  fill: 'none',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

function Haldi(props: SVGProps<SVGGElement>) {
  return <g fill="var(--color-action)" stroke="none" {...props} />
}

const ICONS: Record<ItemCategory, ReactNode> = {
  grains: (
    <>
      <Haldi>
        <path d="M7 9c0-1.8 2-2.5 5-2.5S17 7.2 17 9v9c0 2-2 3-5 3s-5-1-5-3V9Z" />
      </Haldi>
      <path d="M7 9c0-1.8 2-2.5 5-2.5S17 7.2 17 9v9c0 2-2 3-5 3s-5-1-5-3V9Z" {...SHARED} />
      <path d="M10 6.5c0-1.4.9-2.5 2-2.5s2 1.1 2 2.5" {...SHARED} />
      <path d="M8.5 13h7" {...SHARED} />
    </>
  ),
  flour: (
    <>
      <Haldi>
        <path d="M7.5 10c0-1.5 1.9-2 4.5-2s4.5.5 4.5 2v8c0 1.8-2 2.7-4.5 2.7S7.5 19.8 7.5 18v-8Z" />
      </Haldi>
      <path d="M7.5 10c0-1.5 1.9-2 4.5-2s4.5.5 4.5 2v8c0 1.8-2 2.7-4.5 2.7S7.5 19.8 7.5 18v-8Z" {...SHARED} />
      <circle cx="9" cy="5.5" r="1" {...SHARED} />
      <circle cx="12.5" cy="4" r="1.1" {...SHARED} />
      <circle cx="15" cy="6" r="0.9" {...SHARED} />
    </>
  ),
  oil: (
    <>
      <Haldi>
        <rect x="6.5" y="9" width="9" height="11" rx="1" />
      </Haldi>
      <rect x="6.5" y="9" width="9" height="11" rx="1" {...SHARED} />
      <path d="M9 9V6.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V9" {...SHARED} />
      <path d="M15.5 11.5 18 10.5" {...SHARED} />
    </>
  ),
  milk: (
    <>
      <Haldi>
        <path d="M9.5 4h5l1.5 5.5V19a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9.5L9.5 4Z" />
      </Haldi>
      <path d="M9.5 4h5l1.5 5.5V19a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9.5L9.5 4Z" {...SHARED} />
      <path d="M8 9.5h8" {...SHARED} />
    </>
  ),
  biscuits: (
    <>
      <Haldi>
        <circle cx="10" cy="15" r="4" />
      </Haldi>
      <circle cx="10" cy="15" r="4" {...SHARED} />
      <circle cx="14.5" cy="10" r="4" {...SHARED} />
      <circle cx="10" cy="15" r="1" {...SHARED} />
      <circle cx="14.5" cy="10" r="1" {...SHARED} />
    </>
  ),
  soap: (
    <>
      <Haldi>
        <rect x="5.5" y="9" width="13" height="8" rx="2" />
      </Haldi>
      <rect x="5.5" y="9" width="13" height="8" rx="2" {...SHARED} />
      <path d="M8 13.5 10.5 11m2 5 2.5-2.5" {...SHARED} />
    </>
  ),
  spices: (
    <>
      <Haldi>
        <path d="M8 10.5h8V18a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-7.5Z" />
      </Haldi>
      <path d="M8 10.5h8V18a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-7.5Z" {...SHARED} />
      <rect x="7" y="7.5" width="10" height="3" rx="1" {...SHARED} />
    </>
  ),
  tea: (
    <>
      <Haldi>
        <path d="M6 11h10v5a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4v-5Z" />
      </Haldi>
      <path d="M6 11h10v5a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4v-5Z" {...SHARED} />
      <path d="M16 12.5h1.5a2 2 0 0 1 0 4H16" {...SHARED} />
      <path d="M8.5 8c0-1 .8-1 .8-2M12 8c0-1 .8-1 .8-2" {...SHARED} />
    </>
  ),
  snacks: (
    <>
      <Haldi>
        <path d="M7 9.5h10V18a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9.5Z" />
      </Haldi>
      <path d="M7 9.5h10V18a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V9.5Z" {...SHARED} />
      <path d="M7 9.5 9 6l1.5 2L12 6l1.5 2L15 6l2 3.5" {...SHARED} />
    </>
  ),
  other: (
    <>
      <Haldi>
        <rect x="6.5" y="8.5" width="11" height="11" rx="1.5" />
      </Haldi>
      <rect x="6.5" y="8.5" width="11" height="11" rx="1.5" {...SHARED} />
      <path d="M6.5 12h11" {...SHARED} />
    </>
  ),
}

export function ItemIcon({ category, size = 24, className }: { category: ItemCategory; size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      role="img"
      aria-label={`${category} item`}
    >
      {ICONS[category]}
    </svg>
  )
}
