import { motion } from 'framer-motion'
import { Radar, ShieldCheck, Skull, TriangleAlert } from 'lucide-react'

export function CyberRadarHero({
  verdict,
  scanning,
}: {
  verdict?: 'SAFE' | 'CAUTION' | 'DANGER' | null
  scanning?: boolean
}) {
  const accent =
    verdict === 'DANGER'
      ? { ring: 'border-red-500/40', core: 'bg-red-500/15 border-red-400 text-red-400', sweep: 'from-red-500/40', Icon: Skull }
      : verdict === 'CAUTION'
        ? { ring: 'border-amber-500/40', core: 'bg-amber-500/15 border-amber-400 text-amber-400', sweep: 'from-amber-500/40', Icon: TriangleAlert }
        : { ring: 'border-emerald-500/40', core: 'bg-emerald-500/15 border-emerald-400 text-emerald-400', sweep: 'from-emerald-500/40', Icon: ShieldCheck }

  const Icon = scanning ? Radar : accent.Icon

  return (
    <div className="relative mx-auto flex h-32 w-32 items-center justify-center">
      {/* Expanding Sonar Rings */}
      {[0, 0.9, 1.8].map((delay) => (
        <motion.div
          key={delay}
          className={`absolute h-24 w-24 rounded-full border ${accent.ring}`}
          initial={{ scale: 0.65, opacity: 0.8 }}
          animate={{ scale: 1.85, opacity: 0 }}
          transition={{
            duration: scanning ? 1.5 : 2.7,
            repeat: Infinity,
            delay,
            ease: 'easeOut',
          }}
        />
      ))}

      {/* Rotating Radar Sweep */}
      <div className="animate-radar-sweep absolute h-28 w-28 rounded-full border border-slate-700/60">
        <div
          className={`h-1/2 w-1/2 rounded-tl-full bg-gradient-to-br ${accent.sweep} to-transparent`}
        />
      </div>

      {/* Glowing Shield Core */}
      <motion.div
        animate={{ scale: scanning ? [1, 1.12, 1] : [1, 1.05, 1] }}
        transition={{ duration: scanning ? 0.8 : 2.2, repeat: Infinity, ease: 'easeInOut' }}
        className={`relative z-10 flex h-16 w-16 items-center justify-center rounded-2xl border-2 backdrop-blur-md shadow-2xl ${accent.core}`}
      >
        <Icon className="h-8 w-8" />
      </motion.div>
    </div>
  )
}
