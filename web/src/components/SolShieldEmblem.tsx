import { motion } from 'framer-motion'

/**
 * Tactile layered glass-and-titanium shield emblem with subtle spring motion.
 * Shifts its precision core accent to match the active security verdict.
 */
export function SolShieldEmblem({
  verdict,
  scanning,
}: {
  verdict?: 'SAFE' | 'CAUTION' | 'DANGER' | null
  scanning?: boolean
}) {
  const accent =
    verdict === 'DANGER'
      ? '#BE123C'
      : verdict === 'CAUTION'
        ? '#B45309'
        : verdict === 'SAFE'
          ? '#047857'
          : '#1D4ED8'

  return (
    <div className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center">
      {/* Subtle breathing halo only when actively scanning */}
      {scanning ? (
        <motion.div
          initial={{ scale: 0.85, opacity: 0.5 }}
          animate={{ scale: 1.45, opacity: 0 }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeOut' }}
          className="absolute inset-0 rounded-2xl border-2"
          style={{ borderColor: accent }}
        />
      ) : null}

      <motion.div
        animate={{ y: [0, -3, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-[#DCE1EB] bg-white shadow-[0_6px_20px_rgba(15,23,42,0.08)]"
      >
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
          <defs>
            <linearGradient id="shield-body" x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
          </defs>
          <path
            d="M16 3L5.5 7.2V15.3C5.5 21.8 10 27.6 16 29.2C22 27.6 26.5 21.8 26.5 15.3V7.2L16 3Z"
            fill="url(#shield-body)"
          />
          <motion.path
            d="M16 6.5L8.5 9.5V15.2C8.5 20.1 11.7 24.4 16 25.8C20.3 24.4 23.5 20.1 23.5 15.2V9.5L16 6.5Z"
            animate={{ fill: accent }}
            transition={{ duration: 0.35 }}
            fillOpacity="0.92"
          />
          <path
            d="M12.6 16.1L14.9 18.4L19.8 13.4"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </motion.div>
    </div>
  )
}
