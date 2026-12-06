import { motion } from 'framer-motion'

/**
 * Precision semicircular instrument dial (0-100 risk score)
 * Tactile Swiss security meter instead of generic neon rings.
 */
export function RiskDial({
  score,
  verdict,
}: {
  score: number
  verdict: 'SAFE' | 'CAUTION' | 'DANGER'
}) {
  const width = 180
  const height = 104
  const stroke = 12
  const radius = 72
  const cx = width / 2
  const cy = 88
  const arcLen = Math.PI * radius

  const color =
    verdict === 'DANGER'
      ? '#BE123C'
      : verdict === 'CAUTION'
        ? '#B45309'
        : '#047857'

  const trackBg =
    verdict === 'DANGER'
      ? '#FFE4E6'
      : verdict === 'CAUTION'
        ? '#FEF3C7'
        : '#D1FAE5'

  const clamped = Math.max(0, Math.min(100, score))
  const angleDeg = -90 + (clamped / 100) * 180

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width, height }}>
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          {/* Background semi-arc */}
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
            fill="none"
            stroke={trackBg}
            strokeWidth={stroke}
            strokeLinecap="round"
          />
          {/* Active animated arc */}
          <motion.path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={arcLen}
            initial={{ strokeDashoffset: arcLen }}
            animate={{ strokeDashoffset: arcLen * (1 - Math.max(3, clamped) / 100) }}
            transition={{ type: 'spring', stiffness: 75, damping: 16 }}
          />
          {/* Precision needle translated to (cx, cy) so rotation pivot is always (0, 0) */}
          <g transform={`translate(${cx}, ${cy})`}>
            <motion.g
              initial={{ rotate: -90 }}
              animate={{ rotate: angleDeg }}
              transition={{ type: 'spring', stiffness: 70, damping: 15 }}
            >
              {/* Invisible symmetric circle ensures 50% 50% fill-box center is exact (0, 0) */}
              <circle cx={0} cy={0} r={radius - 16} fill="transparent" />
              <line
                x1={0}
                y1={0}
                x2={0}
                y2={-(radius - 16)}
                stroke="#0F172A"
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            </motion.g>
            <circle cx={0} cy={0} r={5} fill="#0F172A" />
            <circle cx={0} cy={0} r={2} fill="#FFFFFF" />
          </g>
        </svg>
      </div>
      <div className="-mt-1 flex items-baseline gap-1.5">
        <span className="font-mono-num text-3xl font-semibold tracking-tight text-[#0F172A]">
          {score}
        </span>
        <span className="text-xs font-medium text-[#64748B]">/ 100 risk</span>
      </div>
      <span
        className="mt-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
        style={{ backgroundColor: trackBg, color }}
      >
        {verdict === 'DANGER' ? 'High risk' : verdict === 'CAUTION' ? 'Use caution' : 'Looks safe'}
      </span>
    </div>
  )
}
