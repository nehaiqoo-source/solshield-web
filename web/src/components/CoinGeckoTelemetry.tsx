import { motion } from 'framer-motion'

export function PriceSparkline({
  points,
  change24h,
}: {
  points: Array<{ t: number; price: number }>
  change24h: number | null
}) {
  if (!points || points.length < 2) return null

  const width = 260
  const height = 64
  const pad = 6
  const prices = points.map((p) => p.price)
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  const span = max - min || min * 0.01 || 1

  const coords = points.map((p, i) => {
    const x = pad + (i / (points.length - 1)) * (width - pad * 2)
    const y = height - pad - ((p.price - min) / span) * (height - pad * 2)
    return [x, y] as const
  })

  const lineD = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const areaD = `${lineD} L ${coords[coords.length - 1][0].toFixed(1)} ${height} L ${coords[0][0].toFixed(1)} ${height} Z`

  const isDown = (change24h ?? prices[prices.length - 1] - prices[0]) < 0
  const stroke = isDown ? '#BE123C' : '#047857'
  const fillId = isDown ? 'cg-spark-down' : 'cg-spark-up'

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[#526075]">24h price curve (CoinGecko OHLCV)</span>
        {change24h !== null ? (
          <span className={`font-mono-num font-semibold ${isDown ? 'text-[#BE123C]' : 'text-[#047857]'}`}>
            {change24h >= 0 ? '+' : ''}
            {change24h.toFixed(2)}%
          </span>
        ) : null}
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-16 w-full overflow-visible">
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity="0.18" />
            <stop offset="100%" stopColor={stroke} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <motion.path
          d={areaD}
          fill={`url(#${fillId})`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.25 }}
        />
        <motion.path
          d={lineD}
          fill="none"
          stroke={stroke}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
    </div>
  )
}

export function WhaleHoldersBar({
  top10Pct,
  holders,
}: {
  top10Pct: number | null
  holders: Array<{ address: string; label: string | null; percentage: number }>
}) {
  if (!holders || holders.length === 0) return null

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[#526075]">Top 5 whale wallets (CoinGecko Top Holders)</span>
        {top10Pct !== null ? (
          <span className="font-mono-num font-semibold text-[#0F172A]">Top 10: {top10Pct}%</span>
        ) : null}
      </div>
      <div className="space-y-1.5">
        {holders.slice(0, 5).map((h, i) => {
          const pct = Math.min(100, Math.max(1, h.percentage))
          const risky = h.percentage >= 15
          return (
            <div key={`${h.address}-${i}`} className="flex items-center gap-2.5 text-xs">
              <span className="font-mono-num w-24 shrink-0 truncate text-[#64748B]">
                {h.label || (h.address ? `${h.address.slice(0, 4)}...${h.address.slice(-4)}` : `Wallet ${i + 1}`)}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F1F5F9]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ type: 'spring', stiffness: 120, damping: 20, delay: i * 0.06 }}
                  className={`h-full rounded-full ${risky ? 'bg-[#BE123C]' : 'bg-[#1D4ED8]'}`}
                />
              </div>
              <span className="font-mono-num w-12 text-right font-semibold text-[#0F172A]">
                {h.percentage.toFixed(1)}%
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function TradePressureBar({
  buys,
  sells,
  lpRemovals,
  removedUsd,
}: {
  buys: number
  sells: number
  lpRemovals: number
  removedUsd: number
}) {
  const total = buys + sells
  if (total === 0 && lpRemovals === 0) return null
  const buyPct = total > 0 ? Math.round((buys / total) * 100) : 50

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[#526075]">Recent trade flow (CoinGecko Trades)</span>
        <span className="font-mono-num text-[#0F172A]">
          <span className="font-semibold text-[#047857]">{buys} buys</span>
          {' / '}
          <span className="font-semibold text-[#BE123C]">{sells} sells</span>
        </span>
      </div>
      {total > 0 ? (
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#FFE4E6]">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${buyPct}%` }}
            transition={{ type: 'spring', stiffness: 110, damping: 20 }}
            className="h-full bg-[#047857]"
          />
        </div>
      ) : null}
      {lpRemovals > 0 ? (
        <p className="text-[11px] font-semibold text-[#BE123C]">
          Alert: {lpRemovals} liquidity removal event(s) (${removedUsd.toLocaleString()} pulled)
        </p>
      ) : null}
    </div>
  )
}
