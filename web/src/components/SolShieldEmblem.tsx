import { motion } from 'framer-motion'

/**
 * Tactile layered titanium-and-glass shield emblem with continuous orbit ring,
 * gentle floating physics, hover spring pop, and verdict-reactive pulse.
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
    <div className="relative mx-auto mb-5 flex h-20 w-20 items-center justify-center">
      {/* Subtle rotating precision orbit ring */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: scanning ? 2.2 : 12, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute inset-0 rounded-full border border-dashed"
        style={{ borderColor: `${accent}44` }}
      >
        <span
          className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full"
          style={{ backgroundColor: accent }}
        />
      </motion.div>

      {/* Expanding sonar pulse on scan */}
      {scanning ? (
        <>
          <motion.div
            initial={{ scale: 0.75, opacity: 0.6 }}
            animate={{ scale: 1.55, opacity: 0 }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-1 rounded-full border-2"
            style={{ borderColor: accent }}
          />
          <motion.div
            initial={{ scale: 0.75, opacity: 0.45 }}
            animate={{ scale: 1.55, opacity: 0 }}
            transition={{ duration: 1.2, delay: 0.6, repeat: Infinity, ease: 'easeOut' }}
            className="pointer-events-none absolute inset-1 rounded-full border-2"
            style={{ borderColor: accent }}
          />
        </>
      ) : null}

      <motion.div
        animate={{ y: [0, -4, 0] }}
        transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
        whileHover={{ scale: 1.08, rotate: -3 }}
        whileTap={{ scale: 0.94 }}
        className="relative flex h-14 w-14 cursor-pointer items-center justify-center rounded-2xl border border-[#DCE1EB] bg-white shadow-[0_8px_24px_rgba(15,23,42,0.09)]"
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
            fillOpacity="0.94"
          />
          <motion.path
            d="M12.6 16.1L14.9 18.4L19.8 13.4"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.6, delay: 0.15 }}
          />
        </svg>
      </motion.div>
    </div>
  )
}
