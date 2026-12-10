import { animate, motion, useMotionValue, useTransform } from 'framer-motion'
import { useEffect } from 'react'

/**
 * Precision semicircular instrument dial (0-100 risk score)
 * with spring-animated needle + smooth score count-up.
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

  const count = useMotionValue(0)
  const rounded = useTransform(count, (v) => Math.round(v))

  useEffect(() => {
    count.set(0)
    const controls = animate(count, clamped, {
      duration: 0.85,
      ease: [0.22, 1, 0.36, 1],
    })
    return () => controls.stop()
  }, [clamped, count])

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width, height }}>
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
            fill="none"
            stroke={trackBg}
            strokeWidth={stroke}
            strokeLinecap="round"
          />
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
          <g transform={`translate(${cx}, ${cy})`}>
            <motion.g
              initial={{ rotate: -90 }}
              animate={{ rotate: angleDeg }}
              transition={{ type: 'spring', stiffness: 68, damping: 14 }}
            >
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
        <motion.span className="font-mono-num text-3xl font-semibold tracking-tight text-[#0F172A]">
          {rounded}
        </motion.span>
        <span className="text-xs font-medium text-[#64748B]">/ 100 risk</span>
      </div>
      <motion.span
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2, type: 'spring', stiffness: 320, damping: 22 }}
        className="mt-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
        style={{ backgroundColor: trackBg, color }}
      >
        {verdict === 'DANGER' ? 'High risk' : verdict === 'CAUTION' ? 'Use caution' : 'Looks safe'}
      </motion.span>
    </div>
  )
}
