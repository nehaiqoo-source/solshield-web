import { motion } from 'framer-motion'
import { ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react'

export function RiskGauge({
  score,
  verdict,
}: {
  score: number
  verdict: 'SAFE' | 'CAUTION' | 'DANGER'
}) {
  const size = 132
  const stroke = 10
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r

  const palette =
    verdict === 'DANGER'
      ? { stroke: '#ef4444', glow: 'rgba(239,68,68,0.45)', text: 'text-red-400', Icon: ShieldAlert }
      : verdict === 'CAUTION'
        ? { stroke: '#f59e0b', glow: 'rgba(245,158,11,0.45)', text: 'text-amber-400', Icon: ShieldQuestion }
        : { stroke: '#10b981', glow: 'rgba(16,185,129,0.45)', text: 'text-emerald-400', Icon: ShieldCheck }

  const Icon = palette.Icon

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <motion.div
        animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.65, 0.35] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute inset-2 rounded-full blur-xl"
        style={{ backgroundColor: palette.glow }}
      />
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(148,163,184,0.16)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={palette.stroke}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ * (1 - Math.max(5, score) / 100) }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <Icon className={`h-5 w-5 ${palette.text}`} />
        <motion.span
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`text-2xl font-black tracking-tight ${palette.text}`}
        >
          {score}
        </motion.span>
        <span className={`text-[10px] font-bold tracking-widest uppercase ${palette.text}`}>
          {verdict}
        </span>
      </div>
    </div>
  )
}
