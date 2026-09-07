/** Small geometric mascots, shared by the header and theme picker. */
export default function Character({
  theme,
}: {
  theme: 'normal' | 'cute' | 'weird'
}) {
  return (
    <svg
      className="character"
      data-character={theme}
      viewBox="0 0 100 100"
      aria-hidden="true"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {theme === 'normal' ? (
        <g transform="rotate(7 50 50)">
          <rect x="24" y="20" width="56" height="68" rx="18" fill="#dce3d3" />
          <rect
            x="19"
            y="15"
            width="56"
            height="68"
            rx="18"
            fill="#eff2e9"
            stroke="#52664d"
            strokeWidth="2"
          />
          <path
            d="M36 36v5m22-5v5m-11 13v14m-7-7h14"
            stroke="#52664d"
            strokeWidth="3"
          />
        </g>
      ) : theme === 'cute' ? (
        <>
          <path
            d="M28 36Q13 5 28 8Q38 10 40 30M59 30Q65 5 76 10Q87 17 72 40"
            fill="#ffe1ec"
            stroke="#b75c80"
            strokeWidth="2"
          />
          <path
            d="M21 75Q7 34 49 30Q90 30 82 73Q80 87 52 89Q27 90 21 75"
            fill="#efd1de"
          />
          <path
            d="M17 70Q7 30 48 28Q87 28 79 69Q77 83 49 85Q23 86 17 70"
            fill="#fff0f5"
            stroke="#b75c80"
            strokeWidth="2"
          />
          <path
            d="M34 49v3m27-3v3m-21 9q7 9 14 0"
            stroke="#a14a70"
            strokeWidth="3"
          />
          <ellipse cx="25" cy="59" rx="5" ry="3" fill="#efb0c8" />
          <ellipse cx="70" cy="59" rx="5" ry="3" fill="#efb0c8" />
        </>
      ) : (
        <g transform="rotate(-8 50 50)">
          <path
            d="M28 68 22 85m27-14 2 17m20-22 11 15"
            stroke="#556b37"
            strokeWidth="5"
          />
          <path
            d="M15 57Q12 17 56 23Q90 26 86 63Q77 80 50 78Q19 79 15 57"
            fill="#b1cc80"
          />
          <path
            d="M11 52Q8 12 52 18Q86 21 82 58Q73 75 46 73Q15 74 11 52"
            fill="#dcf5ae"
            stroke="#556b37"
            strokeWidth="2"
          />
          <ellipse
            cx="47"
            cy="42"
            rx="16"
            ry="17"
            fill="#fffdf5"
            stroke="#556b37"
            strokeWidth="2"
          />
          <circle cx="50" cy="40" r="6" fill="#556b37" />
          <path d="m41 63 7 2 7-3" stroke="#556b37" strokeWidth="3" />
        </g>
      )}
    </svg>
  )
}
