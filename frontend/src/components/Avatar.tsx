const BACKDROPS = ['#8fc9a8', '#f2a27c', '#b9a3e3', '#f5c542', '#9cc4e4']
const SKIN = ['#f1c27d', '#e0ac69', '#c68642', '#f5d0a9', '#d9a066']
const HAIR = ['#3a2a1c', '#5b3a1e', '#1f1a17', '#7a4a24']

function hashName(name: string): number {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  return hash
}

/** Deterministic drawn face per name - inline SVG so no image assets ship. */
export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const h = hashName(name.trim().toLowerCase())
  const backdrop = BACKDROPS[h % BACKDROPS.length]
  const skin = SKIN[(h >>> 3) % SKIN.length]
  const hair = HAIR[(h >>> 6) % HAIR.length]
  const longHair = (h >>> 9) % 2 === 1

  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="shrink-0">
      <circle cx="20" cy="20" r="20" fill={backdrop} />
      {longHair && <path d="M9 19c0-8 5-12 11-12s11 4 11 12v13H9V19Z" fill={hair} />}
      <path d="M8 40c1-7 6-10 12-10s11 3 12 10Z" fill={backdrop} stroke="#3a2a1c" strokeOpacity="0.35" />
      <circle cx="20" cy="19" r="9" fill={skin} stroke="#3a2a1c" strokeWidth="1" strokeOpacity="0.5" />
      <path d={longHair ? 'M11 18c0-6 4-9 9-9s9 3 9 9c-3-1-6-3-8-6-2 3-6 5-10 6Z' : 'M11 17c0-6 4-8 9-8s9 2 9 8c-2-2-5-3-9-3s-7 1-9 3Z'} fill={hair} />
      <circle cx="16.5" cy="20" r="1.2" fill="#2a1f17" />
      <circle cx="23.5" cy="20" r="1.2" fill="#2a1f17" />
      <path d="M17 23.5c1.6 1.5 4.4 1.5 6 0" stroke="#2a1f17" strokeWidth="1.2" strokeLinecap="round" fill="none" />
    </svg>
  )
}
