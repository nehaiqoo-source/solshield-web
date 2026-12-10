import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  Wallet,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { PriceSparkline, TradePressureBar, WhaleHoldersBar } from './components/CoinGeckoTelemetry'
import { ExitTrapSimulator } from './components/ExitTrapSimulator'
import { RiskDial } from './components/RiskDial'
import { SolShieldEmblem } from './components/SolShieldEmblem'
import { type DelegateApproval, revokeTokenDelegate } from './lib/revokeSolana'

type TabKey = 'token' | 'pools' | 'wallet' | 'phishing'
type Verdict = 'SAFE' | 'CAUTION' | 'DANGER'

interface Finding {
  type: 'red' | 'amber' | 'green'
  title: string
  detail: string
}

interface UrlAuditResult {
  url: string
  hostname: string
  verdict: Verdict
  riskScore: number
  recommendation: string
  impersonatedBrand?: { name: string; host: string } | null
  findings: Finding[]
}

interface TokenAuditResult {
  address: string
  verdict: Verdict
  riskScore: number
  recommendation: string
  token: {
    name: string
    symbol: string
    imageUrl: string | null
    priceUsd: number | null
    fdvUsd?: number | null
    totalReserveUsd: number | null
    volume24hUsd: number | null
    priceChange24h: number | null
    gtScore: number | null
  }
  holders: {
    top10Pct: number | null
    topHoldersPreview?: Array<{ address: string; label: string | null; percentage: number }>
  }
  sparkline?: Array<{ t: number; price: number }>
  activity?: {
    recentBuys: number
    recentSells: number
    liquidityRemovalsCount: number
    removedLiquidityUsd: number
  }
  endpointsUsed?: string[]
  findings: Finding[]
}

interface WalletAuditResult {
  address: string
  totalValueUsd: number
  suspiciousCount: number
  dustCount: number
  hygieneScore: number
  holdings: Array<{
    address: string
    symbol: string
    name: string
    status: 'CLEAN' | 'DUST' | 'SUSPICIOUS'
    reason: string
  }>
}

interface WalletDelegatesResult {
  address: string
  totalTokenAccounts: number
  activeApprovalsCount: number
  approvals: DelegateApproval[]
}

interface LiveFeedItem {
  mint: string
  name: string
  dex: string
  reserveUsd: number
  risk: 'HIGH' | 'MEDIUM' | 'LOW'
}

declare global {
  interface Window {
    solana?: {
      connect: () => Promise<{ publicKey: { toString: () => string } }>
    }
  }
}

function fmtUsd(v: number | null | undefined) {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—'
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`
  if (v >= 1_000) return `$${(v / 1_000).toFixed(1)}K`
  if (v > 0 && v < 0.01) return `$${v.toPrecision(3)}`
  return `$${v.toFixed(2)}`
}

export default function App() {
  // CoinGecko-first default tab: Token Audit
  const [tab, setTab] = useState<TabKey>('token')
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copiedBlink, setCopiedBlink] = useState(false)

  const [urlResult, setUrlResult] = useState<UrlAuditResult | null>(null)
  const [tokenResult, setTokenResult] = useState<TokenAuditResult | null>(null)
  const [walletResult, setWalletResult] = useState<WalletAuditResult | null>(null)
  const [delegatesResult, setDelegatesResult] = useState<WalletDelegatesResult | null>(null)
  const [revokingAccount, setRevokingAccount] = useState<string | null>(null)
  const [revokedSigs, setRevokedSigs] = useState<Record<string, string>>({})
  const [connectedWallet, setConnectedWallet] = useState<string | null>(null)
  const [liveFeed, setLiveFeed] = useState<LiveFeedItem[]>([])
  const [feedLoading, setFeedLoading] = useState(false)

  async function loadFeed() {
    setFeedLoading(true)
    try {
      const r = await fetch('/api/feed/live')
      if (r.ok) {
        const data = await r.json()
        if (Array.isArray(data?.items)) setLiveFeed(data.items)
      }
    } catch {
      // ignore
    } finally {
      setFeedLoading(false)
    }
  }

  useEffect(() => {
    void loadFeed()
  }, [])

  const activeVerdict: Verdict | null =
    tab === 'token'
      ? tokenResult?.verdict ?? null
      : tab === 'phishing'
        ? urlResult?.verdict ?? null
        : tab === 'wallet' && walletResult
          ? walletResult.hygieneScore < 55
            ? 'DANGER'
            : walletResult.hygieneScore < 85
              ? 'CAUTION'
              : 'SAFE'
          : null

  async function runScan(overrideValue?: string, overrideTab?: Exclude<TabKey, 'pools'>) {
    const targetTab = overrideTab ?? (tab === 'pools' ? 'token' : tab)
    const value = (overrideValue ?? input).trim()
    if (!value) return

    setError(null)
    setLoading(true)
    try {
      if (targetTab === 'phishing') {
        const res = await fetch('/api/audit/url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: value }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Could not check this link.')
        setUrlResult(data)
      } else if (targetTab === 'token') {
        const res = await fetch(`/api/audit/token/${encodeURIComponent(value)}`)
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Could not audit this token.')
        setTokenResult(data)
      } else {
        const [walRes, delRes] = await Promise.all([
          fetch(`/api/audit/wallet/${encodeURIComponent(value)}`),
          fetch(`/api/wallet/${encodeURIComponent(value)}/delegates`),
        ])
        const walData = await walRes.json()
        const delData = await delRes.json().catch(() => null)
        if (!walRes.ok) throw new Error(walData.error || 'Could not scan this wallet.')
        setWalletResult(walData)
        setDelegatesResult(delRes.ok ? delData : null)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'SolShield server is unreachable.')
    } finally {
      setLoading(false)
    }
  }

  async function handleConnectWallet() {
    if (!window.solana) {
      setTab('wallet')
      setError('No browser wallet found. Paste any public Solana wallet address below.')
      return
    }
    try {
      const resp = await window.solana.connect()
      const addr = resp.publicKey.toString()
      setConnectedWallet(addr)
      setTab('wallet')
      setInput(addr)
      void runScan(addr, 'wallet')
    } catch {
      setError('Wallet connection cancelled.')
    }
  }

  function copyBlinkLink(mint: string) {
    navigator.clipboard.writeText(`${window.location.origin}/api/actions/check?mint=${mint}`)
    setCopiedBlink(true)
    setTimeout(() => setCopiedBlink(false), 2000)
  }

  async function handleRevoke(approval: DelegateApproval) {
    if (!connectedWallet) {
      setError('Connect your Phantom or Solflare wallet first to sign the onchain revoke transaction.')
      return
    }
    setError(null)
    setRevokingAccount(approval.tokenAccount)
    try {
      const sig = await revokeTokenDelegate(approval, connectedWallet)
      setRevokedSigs((prev) => ({ ...prev, [approval.tokenAccount]: sig }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Revoke transaction failed or was cancelled.')
    } finally {
      setRevokingAccount(null)
    }
  }

  const tabs: Array<{ id: TabKey; label: string }> = [
    { id: 'token', label: 'Token' },
    { id: 'pools', label: 'Live pools' },
    { id: 'wallet', label: 'Wallet' },
    { id: 'phishing', label: 'Link' },
  ]

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-[#F7F8FA] text-[#0F172A]">
      {/* Subtle drifting architectural dot grid */}
      <div className="bg-subtle-dots pointer-events-none fixed inset-0 opacity-70" />

      {/* Minimal Header */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 mx-auto flex w-full max-w-3xl items-center justify-between px-6 py-5"
      >
        <div className="flex items-center gap-2.5">
          <motion.div
            whileHover={{ rotate: -8, scale: 1.06 }}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F172A] text-white"
          >
            <Shield className="h-4 w-4" />
          </motion.div>
          <span className="font-display text-base font-bold tracking-tight text-[#0F172A]">
            SolShield
          </span>
          <span className="hidden items-center gap-1.5 rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#047857] sm:inline-flex">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#047857]" />
            CoinGecko API live
          </span>
        </div>

        <motion.button
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.96 }}
          onClick={handleConnectWallet}
          className="inline-flex items-center gap-2 rounded-full border border-[#DCE1EB] bg-white px-4 py-1.5 text-xs font-semibold text-[#0F172A] shadow-xs transition hover:border-[#0F172A]"
        >
          <Wallet className="h-3.5 w-3.5 text-[#1D4ED8]" />
          {connectedWallet
            ? `${connectedWallet.slice(0, 4)}...${connectedWallet.slice(-4)}`
            : 'Connect wallet'}
        </motion.button>
      </motion.header>

      {/* Clean Single-Line Live CoinGecko Pool Ticker */}
      {liveFeed.length > 0 ? (
        <div className="relative z-10 overflow-hidden border-y border-[#E6EAF2] bg-white/75 py-2 backdrop-blur-sm">
          <div className="animate-ticker-marquee flex w-max items-center gap-3 px-4">
            {[...liveFeed.slice(0, 8), ...liveFeed.slice(0, 8)].map((item, idx) => (
              <button
                key={`ticker-${item.mint}-${idx}`}
                onClick={() => {
                  setTab('token')
                  setInput(item.mint)
                  void runScan(item.mint, 'token')
                }}
                className="inline-flex items-center gap-2 rounded-full border border-[#E2E6EE] bg-white px-3 py-1 text-xs transition hover:border-[#1D4ED8] hover:shadow-xs"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    item.risk === 'HIGH'
                      ? 'bg-[#BE123C]'
                      : item.risk === 'MEDIUM'
                        ? 'bg-[#B45309]'
                        : 'bg-[#047857]'
                  }`}
                />
                <span className="font-semibold text-[#0F172A]">{item.name}</span>
                <span className="font-mono-num text-[#64748B]">{fmtUsd(item.reserveUsd)}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Focused Single-Column Stage */}
      <main className="relative z-10 mx-auto w-full max-w-2xl flex-1 px-6 pb-20 pt-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="text-center"
        >
          <SolShieldEmblem verdict={activeVerdict} scanning={loading} />
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
            Check before you sign.
          </h1>
          <p className="mt-2.5 text-sm text-[#526075] sm:text-base">
            Pre-swap long-tail token audits, whale concentration, SPL revoke, and live phishing code scans — powered by CoinGecko API.
          </p>
        </motion.div>

        {/* Clean Segmented Control */}
        <div className="mx-auto mt-7 flex w-fit items-center gap-1 rounded-full border border-[#E2E6EE] bg-white p-1 shadow-xs">
          {tabs.map((item) => {
            const active = tab === item.id
            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id)
                  setInput('')
                  setError(null)
                }}
                className={`relative rounded-full px-4 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  active ? 'text-white' : 'text-[#526075] hover:text-[#0F172A]'
                }`}
              >
                {active ? (
                  <motion.div
                    layoutId="clean-tab-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#0F172A]"
                  />
                ) : null}
                <span className="relative z-10">{item.label}</span>
              </button>
            )
          })}
        </div>

        {/* Search Bar */}
        {tab !== 'pools' ? (
          <div className="mt-6">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void runScan()
              }}
              className="relative overflow-hidden rounded-2xl border border-[#DCE1EB] bg-white p-1.5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] transition focus-within:border-[#1D4ED8] focus-within:ring-4 focus-within:ring-[#1D4ED8]/8"
            >
              {loading ? (
                <div className="pointer-events-none absolute inset-x-0 top-0 h-0.5 overflow-hidden">
                  <div className="animate-scan-progress h-full w-1/3 bg-[#1D4ED8]" />
                </div>
              ) : null}

              <div className="flex items-center gap-2">
                <Search className="ml-3 h-4 w-4 shrink-0 text-[#94A3B8]" />
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={
                    tab === 'token'
                      ? 'Paste any Solana token mint address (e.g. BONK, JUP, long-tail)'
                      : tab === 'wallet'
                        ? 'Paste a Solana wallet address for hygiene & SPL revoke check'
                        : 'Paste a dApp URL (e.g. jup1ter-airdrop.xyz or solscan.io)'
                  }
                  className="font-mono-num w-full bg-transparent py-2.5 text-sm text-[#0F172A] placeholder-[#94A3B8] outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#1E40AF] disabled:opacity-40 sm:text-sm"
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {loading ? 'Auditing' : 'Audit'}
                </button>
              </div>
            </form>

            {/* Subtle Example Shortcuts */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
              <span>Try:</span>
              {tab === 'token' ? (
                <>
                  <TextSample
                    label="BONK"
                    onClick={() => {
                      const m = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'
                      setInput(m)
                      void runScan(m, 'token')
                    }}
                  />
                  <TextSample
                    label="JUP"
                    onClick={() => {
                      const m = 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'
                      setInput(m)
                      void runScan(m, 'token')
                    }}
                  />
                  <TextSample
                    label="WIF"
                    onClick={() => {
                      const m = 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm'
                      setInput(m)
                      void runScan(m, 'token')
                    }}
                  />
                  <TextSample
                    label="USDC"
                    onClick={() => {
                      const m = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
                      setInput(m)
                      void runScan(m, 'token')
                    }}
                  />
                </>
              ) : tab === 'wallet' ? (
                <TextSample
                  label="Sample active wallet"
                  onClick={() => {
                    const w = 'vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg'
                    setInput(w)
                    void runScan(w, 'wallet')
                  }}
                />
              ) : (
                <>
                  <TextSample
                    label="jup1ter-airdrop.xyz"
                    danger
                    onClick={() => {
                      const u = 'https://jup1ter-airdrop.xyz/claim-airdrop'
                      setInput(u)
                      void runScan(u, 'phishing')
                    }}
                  />
                  <TextSample
                    label="solscan.io"
                    onClick={() => {
                      const u = 'https://solscan.io/'
                      setInput(u)
                      void runScan(u, 'phishing')
                    }}
                  />
                  <TextSample
                    label="anchor-lang.com"
                    onClick={() => {
                      const u = 'https://www.anchor-lang.com'
                      setInput(u)
                      void runScan(u, 'phishing')
                    }}
                  />
                </>
              )}
            </div>
          </div>
        ) : null}

        {error ? (
          <div className="mt-6 flex items-center gap-2.5 rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-4 py-3 text-sm text-[#9F1239]">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {/* Active View Stage */}
        <AnimatePresence mode="wait">
          {tab === 'token' && tokenResult ? (
            <motion.section
              key={`token-${tokenResult.address}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="mt-8 overflow-hidden rounded-2xl border border-[#E2E6EE] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.03)]"
            >
              <div className="flex flex-col items-center justify-between gap-6 border-b border-[#F1F5F9] p-7 sm:flex-row">
                <div className="space-y-3 text-center sm:text-left">
                  <div className="flex items-center justify-center gap-3 sm:justify-start">
                    {tokenResult.token.imageUrl ? (
                      <img
                        src={tokenResult.token.imageUrl}
                        alt={tokenResult.token.symbol}
                        className="h-9 w-9 rounded-full border border-[#E2E6EE]"
                      />
                    ) : null}
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#0F172A]">
                        {tokenResult.token.name}{' '}
                        <span className="font-medium text-[#64748B]">({tokenResult.token.symbol})</span>
                      </h2>
                      <p className="font-mono-num text-xs text-[#64748B]">
                        {tokenResult.address.slice(0, 10)}...{tokenResult.address.slice(-6)}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-[#334155]">{tokenResult.recommendation}</p>
                  <button
                    onClick={() => copyBlinkLink(tokenResult.address)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE1EB] px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition hover:border-[#0F172A]"
                  >
                    {copiedBlink ? <Check className="h-3.5 w-3.5 text-[#047857]" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedBlink ? 'Solana Blink copied' : 'Copy Solana Blink'}
                  </button>
                </div>
                <RiskDial score={tokenResult.riskScore} verdict={tokenResult.verdict} />
              </div>

              <div className="grid grid-cols-2 divide-x divide-y divide-[#F1F5F9] border-b border-[#F1F5F9] bg-[#FAFBFD] sm:grid-cols-4 sm:divide-y-0">
                <MetricCell label="Price" value={fmtUsd(tokenResult.token.priceUsd)} />
                <MetricCell label="Liquidity" value={fmtUsd(tokenResult.token.totalReserveUsd)} />
                <MetricCell label="24h volume" value={fmtUsd(tokenResult.token.volume24hUsd)} />
                <MetricCell
                  label="GT score"
                  value={tokenResult.token.gtScore !== null ? `${Math.round(tokenResult.token.gtScore)}/100` : '—'}
                />
              </div>

              {/* Interactive "If I Ape $X" Exit-Trap & Whale-Dump Simulator */}
              <ExitTrapSimulator
                symbol={tokenResult.token.symbol}
                liquidityUsd={tokenResult.token.totalReserveUsd}
                fdvUsd={tokenResult.token.fdvUsd ?? null}
                topWhalePct={tokenResult.holders?.topHoldersPreview?.[0]?.percentage ?? null}
              />

              {/* CoinGecko Analyst+ Visual Telemetry (OHLCV Sparkline, Top 5 Whales, Buy/Sell Flow) */}
              {(tokenResult.sparkline?.length ||
                tokenResult.holders?.topHoldersPreview?.length ||
                (tokenResult.activity && (tokenResult.activity.recentBuys + tokenResult.activity.recentSells > 0))) ? (
                <div className="space-y-5 border-b border-[#F1F5F9] px-7 py-5">
                  {tokenResult.sparkline && tokenResult.sparkline.length >= 2 ? (
                    <PriceSparkline
                      points={tokenResult.sparkline}
                      change24h={tokenResult.token.priceChange24h}
                    />
                  ) : null}

                  {tokenResult.holders?.topHoldersPreview && tokenResult.holders.topHoldersPreview.length > 0 ? (
                    <WhaleHoldersBar
                      top10Pct={tokenResult.holders.top10Pct}
                      holders={tokenResult.holders.topHoldersPreview}
                    />
                  ) : null}

                  {tokenResult.activity ? (
                    <TradePressureBar
                      buys={tokenResult.activity.recentBuys}
                      sells={tokenResult.activity.recentSells}
                      lpRemovals={tokenResult.activity.liquidityRemovalsCount}
                      removedUsd={tokenResult.activity.removedLiquidityUsd}
                    />
                  ) : null}
                </div>
              ) : null}

              <EvidenceList findings={tokenResult.findings} />

              {/* CoinGecko Data Provenance Strip */}
              {tokenResult.endpointsUsed && tokenResult.endpointsUsed.length > 0 ? (
                <div className="border-t border-[#F1F5F9] bg-[#FAFBFD] px-7 py-3 text-[11px] text-[#64748B]">
                  <span className="font-semibold text-[#0F172A]">CoinGecko API sources: </span>
                  <span className="font-mono-num">{tokenResult.endpointsUsed.join(' · ')}</span>
                </div>
              ) : null}
            </motion.section>
          ) : null}

          {tab === 'pools' ? (
            <motion.section
              key="pools-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="mt-8 overflow-hidden rounded-2xl border border-[#E2E6EE] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.03)]"
            >
              <div className="flex items-center justify-between border-b border-[#F1F5F9] px-6 py-4">
                <div>
                  <h2 className="font-display text-base font-bold text-[#0F172A]">
                    New Solana pools
                  </h2>
                  <p className="text-xs text-[#64748B]">Live CoinGecko onchain feed — select any pool to audit</p>
                </div>
                <button
                  onClick={loadFeed}
                  aria-label="Refresh pools"
                  className="rounded-lg border border-[#E2E6EE] p-2 text-[#526075] transition hover:border-[#0F172A] hover:text-[#0F172A]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${feedLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
              <div className="divide-y divide-[#F1F5F9]">
                {liveFeed.length === 0 ? (
                  <div className="px-6 py-8 text-center text-xs text-[#64748B]">Loading live pools...</div>
                ) : (
                  liveFeed.slice(0, 10).map((item, idx) => (
                    <button
                      key={`${item.mint}-${item.dex}-${idx}`}
                      onClick={() => {
                        setTab('token')
                        setInput(item.mint)
                        void runScan(item.mint, 'token')
                      }}
                      className="flex w-full items-center justify-between px-6 py-3.5 text-left transition hover:bg-[#F8FAFC]"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="truncate text-sm font-semibold text-[#0F172A]">{item.name}</p>
                        <p className="font-mono-num text-xs text-[#64748B]">
                          {item.dex} · Liq {fmtUsd(item.reserveUsd)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.risk === 'HIGH'
                            ? 'bg-[#FFE4E6] text-[#BE123C]'
                            : item.risk === 'MEDIUM'
                              ? 'bg-[#FEF3C7] text-[#B45309]'
                              : 'bg-[#D1FAE5] text-[#047857]'
                        }`}
                      >
                        {item.risk === 'HIGH' ? 'High risk' : item.risk === 'MEDIUM' ? 'Watch' : 'Liquid'}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </motion.section>
          ) : null}

          {tab === 'wallet' && walletResult ? (
            <motion.section
              key={`wallet-${walletResult.address}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="mt-8 overflow-hidden rounded-2xl border border-[#E2E6EE] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.03)]"
            >
              <div className="grid grid-cols-2 divide-x divide-y divide-[#F1F5F9] border-b border-[#F1F5F9] bg-[#FAFBFD] sm:grid-cols-4 sm:divide-y-0">
                <MetricCell label="Hygiene" value={`${walletResult.hygieneScore}/100`} />
                <MetricCell label="Value" value={fmtUsd(walletResult.totalValueUsd)} />
                <MetricCell label="Suspicious" value={String(walletResult.suspiciousCount)} />
                <MetricCell
                  label="Approvals"
                  value={delegatesResult ? String(delegatesResult.activeApprovalsCount) : '—'}
                />
              </div>

              {delegatesResult ? (
                <div className="border-b border-[#F1F5F9] px-6 py-4">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    SPL Token Approvals ({delegatesResult.activeApprovalsCount} active across {delegatesResult.totalTokenAccounts} accounts)
                  </p>
                  {delegatesResult.approvals.length === 0 ? (
                    <div className="mt-2 flex items-center gap-2 text-xs text-[#047857]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>No active third-party delegate approvals found. No spender can drain these token accounts.</span>
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2">
                      {delegatesResult.approvals.map((appr) => {
                        const sig = revokedSigs[appr.tokenAccount]
                        const busy = revokingAccount === appr.tokenAccount
                        return (
                          <div
                            key={appr.tokenAccount}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECDD3] bg-[#FFF1F2]/60 px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <p className="font-mono-num truncate text-xs font-semibold text-[#0F172A]">
                                Mint {appr.mint.slice(0, 6)}...{appr.mint.slice(-4)} · Approved {appr.delegatedUiString}
                                {appr.atRiskUsd !== null ? ` (${fmtUsd(appr.atRiskUsd)} at risk)` : ''}
                              </p>
                              <p className="font-mono-num truncate text-[11px] text-[#64748B]">
                                Spender: {appr.delegate.slice(0, 8)}...{appr.delegate.slice(-6)}
                              </p>
                            </div>
                            {sig ? (
                              <a
                                href={`https://solscan.io/tx/${sig}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-[#D1FAE5] px-2.5 py-1 text-xs font-semibold text-[#047857]"
                              >
                                Revoked
                                <ArrowUpRight className="h-3 w-3" />
                              </a>
                            ) : (
                              <button
                                onClick={() => handleRevoke(appr)}
                                disabled={busy}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#BE123C] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#9F1239] disabled:opacity-50"
                              >
                                {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                                {busy ? 'Revoking' : 'Revoke'}
                              </button>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              ) : null}

              <div className="divide-y divide-[#F1F5F9]">
                {walletResult.holdings.slice(0, 10).map((h, i) => (
                  <div
                    key={`${h.address}-${h.symbol}-${i}`}
                    className="flex items-center justify-between gap-4 px-6 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#0F172A]">
                        {h.symbol} <span className="font-normal text-[#64748B]">{h.name}</span>
                      </p>
                      <p className="truncate text-xs text-[#64748B]">{h.reason}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        h.status === 'SUSPICIOUS'
                          ? 'bg-[#FFE4E6] text-[#BE123C]'
                          : h.status === 'DUST'
                            ? 'bg-[#FEF3C7] text-[#B45309]'
                            : 'bg-[#D1FAE5] text-[#047857]'
                      }`}
                    >
                      {h.status === 'SUSPICIOUS' ? 'Suspicious' : h.status === 'DUST' ? 'Dust' : 'Clean'}
                    </span>
                  </div>
                ))}
              </div>
            </motion.section>
          ) : null}

          {tab === 'phishing' && urlResult ? (
            <motion.section
              key={`url-${urlResult.url}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="mt-8 overflow-hidden rounded-2xl border border-[#E2E6EE] bg-white shadow-[0_2px_12px_rgba(15,23,42,0.03)]"
            >
              <div className="flex flex-col items-center justify-between gap-6 border-b border-[#F1F5F9] p-7 sm:flex-row">
                <div className="space-y-2.5 text-center sm:text-left">
                  <p className="font-mono-num text-xs text-[#64748B]">{urlResult.hostname}</p>
                  <h2 className="font-display text-xl font-bold leading-snug text-[#0F172A]">
                    {urlResult.recommendation}
                  </h2>
                  {urlResult.impersonatedBrand ? (
                    <a
                      href={`https://${urlResult.impersonatedBrand.host}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#047857] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#065F46]"
                    >
                      Go to official {urlResult.impersonatedBrand.host}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </div>
                <RiskDial score={urlResult.riskScore} verdict={urlResult.verdict} />
              </div>
              <EvidenceList findings={urlResult.findings} />
            </motion.section>
          ) : null}
        </AnimatePresence>
      </main>

      {/* Quiet Single-Line Footer */}
      <footer className="mx-auto w-full max-w-3xl px-6 py-6 text-center text-xs text-[#64748B]">
        Data powered by{' '}
        <a
          href="https://www.coingecko.com/en/api"
          target="_blank"
          rel="noreferrer"
          className="font-medium text-[#0F172A] underline-offset-2 hover:underline"
        >
          CoinGecko API
        </a>
        {' · '}Chrome extension included in <code className="font-mono-num">solshield-web/extension</code>
      </footer>
    </div>
  )
}

function TextSample({
  label,
  danger,
  onClick,
}: {
  label: string
  danger?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`font-mono-num underline decoration-dotted underline-offset-4 transition ${
        danger
          ? 'text-[#BE123C] hover:text-[#9F1239]'
          : 'text-[#334155] hover:text-[#1D4ED8]'
      }`}
    >
      {label}
    </button>
  )
}

function MetricCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-5 py-3.5">
      <p className="text-xs text-[#64748B]">{label}</p>
      <p className="font-mono-num mt-0.5 text-sm font-semibold text-[#0F172A]">{value}</p>
    </div>
  )
}

function EvidenceList({ findings }: { findings: Finding[] }) {
  return (
    <div className="divide-y divide-[#F1F5F9]">
      {findings.map((f, idx) => (
        <motion.div
          key={`${f.title}-${idx}`}
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.25, delay: idx * 0.055 }}
          className="flex items-start gap-3 px-7 py-4 transition hover:bg-[#FAFBFD]"
        >
          {f.type === 'red' ? (
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#BE123C]" />
          ) : f.type === 'amber' ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#047857]" />
          )}
          <div>
            <p className="text-sm font-semibold text-[#0F172A]">{f.title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#526075]">{f.detail}</p>
          </div>
        </motion.div>
      ))}
    </div>
  )
}
