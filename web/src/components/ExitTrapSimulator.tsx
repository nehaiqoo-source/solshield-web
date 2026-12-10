import { motion } from 'framer-motion'
import { Flame, TrendingDown } from 'lucide-react'
import { useMemo, useState } from 'react'

function fmtUsd(v: number) {
  if (!Number.isFinite(v)) return '—'
  if (Math.abs(v) >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`
  if (Math.abs(v) >= 1_000) return `$${(v / 1_000).toFixed(1)}K`
  return `$${v.toFixed(0)}`
}

/**
 * Real constant-product AMM (x * y = k) Exit-Trap & Whale-Dump Stress Simulator
 * Grounded in live CoinGecko pool liquidity, FDV, and Top Holder % data.
 */
export function ExitTrapSimulator({
  symbol,
  liquidityUsd,
  fdvUsd,
  topWhalePct,
}: {
  symbol: string
  liquidityUsd: number | null
  fdvUsd: number | null
  topWhalePct: number | null
}) {
  const [tradeUsd, setTradeUsd] = useState(1000)
  const [whaleDumpPct, setWhaleDumpPct] = useState(25)

  const effectiveLiq = Math.max(50, liquidityUsd ?? 10_000)
  const halfReserve = effectiveLiq / 2
  const whaleShare = topWhalePct ?? 12
  const effectiveFdv = fdvUsd && fdvUsd > 0 ? fdvUsd : effectiveLiq * 4

  const sim = useMemo(() => {
    const dexFee = 0.003 // 0.30% standard Solana AMM fee

    // 1. Entry slippage on x * y = k pool
    const entryAfterFee = tradeUsd * (1 - dexFee)
    const entryImpact = entryAfterFee / (halfReserve + entryAfterFee)
    const tokensReceivedValueAtSpot = entryAfterFee * (1 - entryImpact)

    // 2. Whale dump shock (top #1 whale sells whaleDumpPct% of their bag)
    const whaleBagUsd = effectiveFdv * (whaleShare / 100)
    const whaleSellUsd = whaleBagUsd * (whaleDumpPct / 100)
    const postWhalePriceRatio = Math.pow(halfReserve / (halfReserve + whaleSellUsd), 2)
    const whaleCrashPct = Math.min(99.5, (1 - postWhalePriceRatio) * 100)

    // 3. Panic exit value after whale dump + exit slippage + exit fee
    const positionBeforeExitSlippage = tokensReceivedValueAtSpot * postWhalePriceRatio
    const remainingQuoteReserve = halfReserve * Math.sqrt(postWhalePriceRatio)
    const exitImpact =
      positionBeforeExitSlippage / (Math.max(1, remainingQuoteReserve) + positionBeforeExitSlippage)
    const exitUsd = Math.max(0, positionBeforeExitSlippage * (1 - exitImpact) * (1 - dexFee))

    const netLossUsd = Math.max(0, tradeUsd - exitUsd)
    const netLossPct = Math.min(99.9, (netLossUsd / tradeUsd) * 100)

    // Build 11 curve points across 0% -> 100% whale dump for live stress curve
    const curve = Array.from({ length: 11 }, (_, idx) => {
      const dp = idx * 10
      const wSell = whaleBagUsd * (dp / 100)
      const pRatio = Math.pow(halfReserve / (halfReserve + wSell), 2)
      const posVal = tokensReceivedValueAtSpot * pRatio
      const remRes = halfReserve * Math.sqrt(pRatio)
      const exImp = posVal / (Math.max(1, remRes) + posVal)
      const out = Math.max(0, posVal * (1 - exImp) * (1 - dexFee))
      return { dumpPct: dp, exitUsd: out }
    })

    const severity: 'SAFE' | 'CAUTION' | 'DANGER' =
      netLossPct >= 35 ? 'DANGER' : netLossPct >= 12 ? 'CAUTION' : 'SAFE'

    return {
      entryImpactPct: entryImpact * 100,
      whaleSellUsd,
      whaleCrashPct,
      exitUsd,
      netLossUsd,
      netLossPct,
      severity,
      curve,
    }
  }, [tradeUsd, whaleDumpPct, halfReserve, effectiveFdv, whaleShare])

  // SVG stress curve geometry
  const W = 320
  const H = 84
  const pad = 8
  const coords = sim.curve.map((pt, i) => {
    const x = pad + (i / 10) * (W - pad * 2)
    const y = H - pad - (pt.exitUsd / Math.max(1, tradeUsd)) * (H - pad * 2)
    return [x, y] as const
  })
  const lineD = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const areaD = `${lineD} L ${coords[coords.length - 1][0].toFixed(1)} ${H} L ${coords[0][0].toFixed(1)} ${H} Z`

  // Active marker position at current whaleDumpPct
  const markerX = pad + (whaleDumpPct / 100) * (W - pad * 2)
  const markerY = H - pad - (sim.exitUsd / Math.max(1, tradeUsd)) * (H - pad * 2)

  const accent =
    sim.severity === 'DANGER' ? '#BE123C' : sim.severity === 'CAUTION' ? '#B45309' : '#047857'
  const badgeBg =
    sim.severity === 'DANGER' ? '#FFE4E6' : sim.severity === 'CAUTION' ? '#FEF3C7' : '#D1FAE5'

  return (
    <div className="space-y-4 border-b border-[#F1F5F9] bg-[#FAFBFD] px-7 py-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0F172A] text-white">
            <Flame className="h-3.5 w-3.5" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-[#0F172A]">
              “If I Ape” Exit-Trap & Whale-Dump Simulator
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Live AMM stress test using {symbol}’s CoinGecko liquidity ({fmtUsd(effectiveLiq)}) & #1 whale ({whaleShare.toFixed(1)}%)
            </p>
          </div>
        </div>
        <span
          className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
          style={{ backgroundColor: badgeBg, color: accent }}
        >
          {sim.severity === 'DANGER'
            ? 'Severe exit trap'
            : sim.severity === 'CAUTION'
              ? 'High slippage risk'
              : 'Liquid exit'}
        </span>
      </div>

      {/* Interactive Sliders */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Trade Size */}
        <div className="space-y-2 rounded-xl border border-[#E2E6EE] bg-white p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#526075]">Your trade size</span>
            <span className="font-mono-num font-bold text-[#0F172A]">{fmtUsd(tradeUsd)}</span>
          </div>
          <input
            type="range"
            min={100}
            max={25000}
            step={100}
            value={tradeUsd}
            onChange={(e) => setTradeUsd(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer accent-[#1D4ED8]"
          />
          <div className="flex justify-between gap-1">
            {[250, 1000, 5000, 10000].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setTradeUsd(amt)}
                className={`font-mono-num flex-1 rounded-md py-1 text-[10px] font-semibold transition ${
                  tradeUsd === amt
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-[#F1F5F9] text-[#526075] hover:bg-[#E2E6EE]'
                }`}
              >
                {fmtUsd(amt)}
              </button>
            ))}
          </div>
        </div>

        {/* Whale Dump Stress */}
        <div className="space-y-2 rounded-xl border border-[#E2E6EE] bg-white p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#526075]">If #1 whale dumps</span>
            <span className="font-mono-num font-bold text-[#BE123C]">{whaleDumpPct}% of bag</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={whaleDumpPct}
            onChange={(e) => setWhaleDumpPct(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer accent-[#BE123C]"
          />
          <div className="flex justify-between gap-1">
            {[0, 25, 50, 100].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => setWhaleDumpPct(pct)}
                className={`font-mono-num flex-1 rounded-md py-1 text-[10px] font-semibold transition ${
                  whaleDumpPct === pct
                    ? 'bg-[#BE123C] text-white'
                    : 'bg-[#F1F5F9] text-[#526075] hover:bg-[#E2E6EE]'
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Simulated Outcome Readout + Interactive Curve */}
      <div className="rounded-xl border border-[#E2E6EE] bg-white p-4">
        <div className="grid grid-cols-3 gap-3 border-b border-[#F1F5F9] pb-3">
          <div>
            <p className="text-[11px] text-[#64748B]">Entry impact</p>
            <p className="font-mono-num text-sm font-bold text-[#0F172A]">
              -{sim.entryImpactPct.toFixed(2)}%
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#64748B]">You get back</p>
            <p className="font-mono-num text-sm font-bold" style={{ color: accent }}>
              {fmtUsd(sim.exitUsd)}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#64748B]">Estimated loss</p>
            <p className="font-mono-num flex items-center gap-1 text-sm font-bold" style={{ color: accent }}>
              <TrendingDown className="h-3.5 w-3.5" />
              -{sim.netLossPct.toFixed(1)}%
            </p>
          </div>
        </div>

        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-[11px] text-[#64748B]">
            <span>Exit value curve (0% → 100% whale dump)</span>
            <span className="font-mono-num">
              Whale sell: {fmtUsd(sim.whaleSellUsd)} (-{sim.whaleCrashPct.toFixed(0)}% price)
            </span>
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="h-20 w-full overflow-visible">
            <defs>
              <linearGradient id="exit-curve-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accent} stopOpacity="0.2" />
                <stop offset="100%" stopColor={accent} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={areaD} fill="url(#exit-curve-fill)" />
            <motion.path
              d={lineD}
              fill="none"
              stroke={accent}
              strokeWidth={2.2}
              strokeLinecap="round"
              initial={false}
              animate={{ d: lineD }}
              transition={{ duration: 0.25 }}
            />
            <motion.circle
              cx={markerX}
              cy={markerY}
              r={5}
              fill="#FFFFFF"
              stroke={accent}
              strokeWidth={2.5}
              animate={{ cx: markerX, cy: markerY }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            />
          </svg>
        </div>
      </div>
    </div>
  )
}
