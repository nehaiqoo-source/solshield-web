import { motion } from 'framer-motion'
import { Flame, RefreshCw, Sparkles, TrendingUp } from 'lucide-react'
import { useState } from 'react'

export interface PulsePoolItem {
  poolAddress: string
  mint: string
  name: string
  dex: string
  priceUsd: number | null
  reserveUsd: number
  volume24hUsd: number
  change24h: number
  buys24h: number
  sells24h: number
  risk: 'HIGH' | 'MEDIUM' | 'LOW'
}

export interface SolanaPulseData {
  trending: PulsePoolItem[]
  topVolume: PulsePoolItem[]
  newPools: PulsePoolItem[]
  totalTopVolumeUsd: number
  dexDominance: Array<{ dex: string; volumeUsd: number; sharePct: number }>
}

function fmtUsd(v: number) {
  if (!Number.isFinite(v)) return '—'
  if (v >= 1_000_000_000) return `$${(v / 1_000_000_000).toFixed(2)}B`
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`
  return `$${v.toFixed(0)}`
}

const DEX_COLORS = ['#1D4ED8', '#047857', '#7C3AED', '#B45309', '#64748B']

export function SolanaPulsePanel({
  pulse,
  loading,
  onRefresh,
  onSelectMint,
}: {
  pulse: SolanaPulseData | null
  loading: boolean
  onRefresh: () => void
  onSelectMint: (mint: string) => void
}) {
  const [lens, setLens] = useState<'trending' | 'volume' | 'new'>('trending')

  const rows =
    lens === 'trending'
      ? pulse?.trending || []
      : lens === 'volume'
        ? pulse?.topVolume || []
        : pulse?.newPools || []

  return (
    <motion.section
      key="solana-pulse"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="mt-8 overflow-hidden rounded-2xl border border-[#E2E6EE] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.03)]"
    >
      {/* Header + Sub-Lens Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9] px-6 py-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Solana Volume & Trending Radar
          </h2>
          <p className="text-xs text-[#64748B]">
            Live CoinGecko Solana leaders — tap any pool to run full audit & exit-trap simulation
          </p>
        </div>
        <button
          onClick={onRefresh}
          aria-label="Refresh Solana pulse"
          className="rounded-lg border border-[#E2E6EE] p-2 text-[#526075] transition hover:border-[#0F172A] hover:text-[#0F172A]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Live DEX Volume Dominance Bar */}
      {pulse && pulse.dexDominance.length > 0 ? (
        <div className="border-b border-[#F1F5F9] bg-[#FAFBFD] px-6 py-4">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#0F172A]">
              Live Solana DEX volume dominance (top 12 pools)
            </span>
            <span className="font-mono-num font-bold text-[#1D4ED8]">
              {fmtUsd(pulse.totalTopVolumeUsd)} 24h vol
            </span>
          </div>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#E2E6EE]">
            {pulse.dexDominance.map((d, i) => (
              <motion.div
                key={d.dex}
                initial={{ width: 0 }}
                animate={{ width: `${d.sharePct}%` }}
                transition={{ duration: 0.6, delay: i * 0.07 }}
                style={{ backgroundColor: DEX_COLORS[i % DEX_COLORS.length] }}
                title={`${d.dex}: ${d.sharePct}% (${fmtUsd(d.volumeUsd)})`}
              />
            ))}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#526075]">
            {pulse.dexDominance.map((d, i) => (
              <span key={d.dex} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: DEX_COLORS[i % DEX_COLORS.length] }}
                />
                <span className="font-medium text-[#0F172A]">{d.dex}</span>
                <span className="font-mono-num">{d.sharePct}%</span>
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {/* Lens Selector Pills */}
      <div className="flex items-center gap-2 border-b border-[#F1F5F9] px-6 py-3">
        {[
          { id: 'trending' as const, label: 'Trending now', Icon: Flame },
          { id: 'volume' as const, label: 'Top 24h volume', Icon: TrendingUp },
          { id: 'new' as const, label: 'New launches', Icon: Sparkles },
        ].map(({ id, label, Icon }) => {
          const active = lens === id
          return (
            <button
              key={id}
              onClick={() => setLens(id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                active
                  ? 'bg-[#0F172A] text-white'
                  : 'bg-[#F1F5F9] text-[#526075] hover:bg-[#E2E6EE] hover:text-[#0F172A]'
              }`}
            >
              <Icon className="h-3 w-3" />
              {label}
            </button>
          )
        })}
      </div>

      {/* Pool Rows */}
      <div className="divide-y divide-[#F1F5F9]">
        {rows.length === 0 ? (
          <div className="px-6 py-8 text-center text-xs text-[#64748B]">
            Loading live Solana trending & volume data from CoinGecko...
          </div>
        ) : (
          rows.map((item, idx) => {
            const isUp = item.change24h >= 0
            return (
              <motion.button
                key={`${lens}-${item.poolAddress}-${idx}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: idx * 0.03 }}
                onClick={() => {
                  if (item.mint) onSelectMint(item.mint)
                }}
                className="flex w-full items-center justify-between gap-3 px-6 py-3.5 text-left transition hover:bg-[#F8FAFC]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-[11px] font-semibold text-[#94A3B8]">
                      #{idx + 1}
                    </span>
                    <p className="truncate text-sm font-semibold text-[#0F172A]">{item.name}</p>
                    <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-medium text-[#526075]">
                      {item.dex}
                    </span>
                  </div>
                  <p className="font-mono-num mt-0.5 text-xs text-[#64748B]">
                    24h vol {fmtUsd(item.volume24hUsd)} · Liq {fmtUsd(item.reserveUsd)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span
                    className={`font-mono-num text-xs font-semibold ${
                      isUp ? 'text-[#047857]' : 'text-[#BE123C]'
                    }`}
                  >
                    {isUp ? '+' : ''}
                    {item.change24h.toFixed(1)}%
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      item.risk === 'HIGH'
                        ? 'bg-[#FFE4E6] text-[#BE123C]'
                        : item.risk === 'MEDIUM'
                          ? 'bg-[#FEF3C7] text-[#B45309]'
                          : 'bg-[#D1FAE5] text-[#047857]'
                    }`}
                  >
                    {item.risk === 'HIGH' ? 'High risk' : item.risk === 'MEDIUM' ? 'Watch' : 'Liquid'}
                  </span>
                </div>
              </motion.button>
            )
          })
        )}
      </div>
    </motion.section>
  )
}
