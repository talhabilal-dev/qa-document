function Lamp() {
  return (
    <svg
      viewBox="0 0 220 260"
      role="img"
      aria-label="A desk lamp casting a pool of light onto an open document"
      className="h-auto w-full"
    >
      <defs>
        <radialGradient id="pool" cx="50%" cy="88%" r="52%">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.5" />
          <stop offset="55%" stopColor="var(--accent)" stopOpacity="0.12" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>

      <ellipse cx="110" cy="226" rx="96" ry="30" fill="url(#pool)" />
      <path d="M72 108 L150 112 L196 224 L26 224 Z" fill="url(#cone)" />

      <g
        fill="none"
        stroke="var(--line-strong)"
        strokeWidth="4"
        strokeLinecap="round"
      >
        <path d="M58 222 L58 150 Q58 120 86 116" />
        <path d="M86 116 L140 92" />
      </g>

      <g transform="rotate(-18 140 92)">
        <path
          d="M120 78 L168 70 L182 96 L134 104 Z"
          fill="var(--surface-raised)"
          stroke="var(--line-strong)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <ellipse cx="140" cy="104" rx="22" ry="7" fill="var(--accent)" opacity="0.85" />
      </g>

      <ellipse cx="58" cy="226" rx="26" ry="7" fill="var(--surface-raised)" stroke="var(--line-strong)" strokeWidth="3" />

      <g stroke="var(--line-strong)" strokeWidth="2">
        <path d="M126 196 L180 188 L196 226 L140 234 Z" fill="var(--surface)" />
        <path d="M130 200 L176 193" stroke="var(--accent)" strokeOpacity="0.55" />
        <path d="M134 208 L178 201" stroke="var(--line-strong)" />
        <path d="M138 216 L178 209" stroke="var(--line-strong)" />
        <path d="M142 224 L176 217" stroke="var(--line-strong)" />
      </g>
    </svg>
  )
}

export default Lamp
