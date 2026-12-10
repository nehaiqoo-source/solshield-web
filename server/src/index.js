import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import { fetchCoinGecko, getApiConfig } from './coingecko.js'
import { analyzePhishingUrl } from './phishingEngine.js'
import { scoreTokenRisk } from './tokenRisk.js'

const app = express()
app.use(cors())
app.use(express.json())

const BASE58_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

app.get('/health', (_req, res) => {
  const { hasKey, plan } = getApiConfig()
  res.json({
    ok: true,
    service: 'solshield-server',
    coingeckoConfigured: hasKey,
    mode: hasKey ? `coingecko-${plan}` : 'geckoterminal-public-fallback',
    attribution: 'Data powered by CoinGecko API',
  })
})

/**
 * Phishing / Typosquatting URL & dApp Audit (plus embedded token check if mint found in URL)
 */
app.post('/api/audit/url', async (req, res) => {
  const rawUrl = String(req.body?.url || '')
  const result = await analyzePhishingUrl(rawUrl)
  if (result.error) return res.status(400).json(result)

  let embeddedTokenAudit = null
  if (result.embeddedMint && BASE58_RE.test(result.embeddedMint)) {
    const [td, ti] = await Promise.all([
      fetchCoinGecko(`/onchain/networks/solana/tokens/${result.embeddedMint}?include=top_pools`, { ttlMs: 30_000 }),
      fetchCoinGecko(`/onchain/networks/solana/tokens/${result.embeddedMint}/info`, { ttlMs: 60_000 }),
    ])
    if (td.ok || ti.ok) {
      embeddedTokenAudit = scoreTokenRisk({
        address: result.embeddedMint,
        tokenData: td.ok ? td.data : null,
        tokenInfo: ti.ok ? ti.data : null,
      })
    }
  }

  res.json({ ...result, embeddedTokenAudit, attribution: 'Data powered by CoinGecko API' })
})

/**
 * Pre-Swap Token & Impersonator Audit
 */
app.get('/api/audit/token/:address', async (req, res) => {
  const address = (req.params.address || '').trim()
  if (!BASE58_RE.test(address)) {
    return res.status(400).json({ error: 'Invalid Solana mint address.' })
  }

  const [td, ti, th, tr, ohlcv] = await Promise.all([
    fetchCoinGecko(`/onchain/networks/solana/tokens/${address}?include=top_pools&include_composition=true`, { ttlMs: 25_000 }),
    fetchCoinGecko(`/onchain/networks/solana/tokens/${address}/info`, { ttlMs: 60_000 }),
    fetchCoinGecko(`/onchain/networks/solana/tokens/${address}/top_holders?holders=20`, { ttlMs: 60_000 }),
    fetchCoinGecko(`/onchain/networks/solana/tokens/${address}/trades`, { ttlMs: 20_000 }),
    fetchCoinGecko(`/onchain/networks/solana/tokens/${address}/ohlcv/hour?aggregate=1&limit=24`, { ttlMs: 60_000 }),
  ])

  if (!td.ok && !ti.ok) {
    return res.status(404).json({
      error: 'Mint not found on Solana DEX pools yet — treat unindexed tokens with extreme caution.',
      address,
      verdict: 'DANGER',
      riskScore: 85,
      attribution: 'Data powered by CoinGecko API',
    })
  }

  let liqData = null
  const topPool = Array.isArray(td.data?.included) ? td.data.included.find((i) => i.type === 'pool') : null
  const poolAddr = topPool?.attributes?.address || topPool?.id?.replace('solana_', '')
  if (poolAddr) {
    const lr = await fetchCoinGecko(`/onchain/networks/solana/pools/${poolAddr}/liquidity_events`, { ttlMs: 30_000 })
    if (lr.ok) liqData = lr.data
  }

  // Fallback to pool OHLCV if token OHLCV isn't available
  let ohlcvData = ohlcv.ok ? ohlcv.data : null
  if (!ohlcvData && poolAddr) {
    const poolOhlcv = await fetchCoinGecko(`/onchain/networks/solana/pools/${poolAddr}/ohlcv/hour?aggregate=1&limit=24`, { ttlMs: 60_000 })
    if (poolOhlcv.ok) ohlcvData = poolOhlcv.data
  }

  const endpointsUsed = [
    td.ok ? '/onchain/networks/solana/tokens/{mint}' : null,
    ti.ok ? '/onchain/networks/solana/tokens/{mint}/info' : null,
    th.ok ? '/top_holders' : null,
    tr.ok ? '/trades' : null,
    ohlcvData ? '/ohlcv/hour' : null,
    liqData ? '/liquidity_events' : null,
  ].filter(Boolean)

  res.json(
    scoreTokenRisk({
      address,
      tokenData: td.ok ? td.data : null,
      tokenInfo: ti.ok ? ti.data : null,
      topHolders: th.ok ? th.data : null,
      liquidityEvents: liqData,
      trades: tr.ok ? tr.data : null,
      ohlcv: ohlcvData,
      endpointsUsed,
    })
  )
})

/**
 * Connected Wallet Toxic-Token / Dust-Scam & PnL Audit (Analyst+)
 */
app.get('/api/audit/wallet/:address', async (req, res) => {
  const address = (req.params.address || '').trim()
  if (!BASE58_RE.test(address)) {
    return res.status(400).json({ error: 'Invalid Solana wallet address.' })
  }

  const [balRes, pnlRes] = await Promise.all([
    fetchCoinGecko(`/onchain/wallets/${address}/balances?networks=solana`, { ttlMs: 30_000 }),
    fetchCoinGecko(`/onchain/wallets/${address}/pnl?networks=solana`, { ttlMs: 60_000 }),
  ])

  if (!balRes.ok) {
    return res.status(balRes.status === 401 ? 401 : 502).json({
      error:
        balRes.status === 401
          ? 'Add COINGECKO_API_KEY (Analyst+ plan) to server/.env to unlock live Wallet Balances & PnL scanning.'
          : 'Could not fetch wallet balances from CoinGecko.',
    })
  }

  const attrs = balRes.data?.data?.attributes || {}
  const balances = Array.isArray(attrs.balances) ? attrs.balances : []

  const holdings = balances.map((item) => {
    const priceUsd = item.price_usd !== null && item.price_usd !== undefined ? Number(item.price_usd) : null
    const valueUsd = item.value_usd !== null && item.value_usd !== undefined ? Number(item.value_usd) : null
    const isNative = item.token_type === 'native'
    const status = !isNative && (priceUsd === null || priceUsd === 0)
      ? 'SUSPICIOUS'
      : !isNative && valueUsd !== null && valueUsd > 0 && valueUsd < 0.05
        ? 'DUST'
        : 'CLEAN'

    return {
      address: item.address || 'So11111111111111111111111111111111111111112',
      symbol: item.symbol || 'UNKNOWN',
      name: item.name || 'Unknown Token',
      balance: item.balance,
      priceUsd,
      valueUsd,
      status,
      reason:
        status === 'SUSPICIOUS'
          ? 'Unpriced SPL token — likely spam airdrop or dead rug-pull.'
          : status === 'DUST'
            ? 'Micro-dust (< $0.05) — potential address-poisoning bait.'
            : 'Active market pricing verified by CoinGecko.',
    }
  })

  const suspiciousCount = holdings.filter((h) => h.status === 'SUSPICIOUS').length
  const dustCount = holdings.filter((h) => h.status === 'DUST').length
  const hygieneScore = Math.max(0, 100 - suspiciousCount * 15 - dustCount * 5)

  res.json({
    address,
    totalValueUsd: Number(attrs.total_value_usd || 0),
    totalHoldings: holdings.length,
    suspiciousCount,
    dustCount,
    hygieneScore,
    pnl: pnlRes.ok ? pnlRes.data?.data?.attributes || null : null,
    holdings,
    attribution: 'Data powered by CoinGecko API',
    checkedAt: new Date().toISOString(),
  })
})

/**
 * Solana SPL Token & Token-2022 Active Delegate Approvals Scanner (for 1-Click Revoke)
 * GET /api/wallet/:address/delegates
 */
const SOLANA_RPC = process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com'
const TOKEN_PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
const TOKEN_2022_PROGRAM = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'

async function fetchProgramTokenAccounts(owner, programId) {
  const res = await fetch(SOLANA_RPC, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getTokenAccountsByOwner',
      params: [owner, { programId }, { encoding: 'jsonParsed' }],
    }),
  })
  if (!res.ok) return []
  const json = await res.json()
  return Array.isArray(json?.result?.value) ? json.result.value : []
}

app.get('/api/wallet/:address/delegates', async (req, res) => {
  const address = (req.params.address || '').trim()
  if (!BASE58_RE.test(address)) {
    return res.status(400).json({ error: 'Invalid Solana wallet address.' })
  }

  try {
    const [classicAccounts, t22Accounts] = await Promise.all([
      fetchProgramTokenAccounts(address, TOKEN_PROGRAM),
      fetchProgramTokenAccounts(address, TOKEN_2022_PROGRAM),
    ])

    const all = [
      ...classicAccounts.map((a) => ({ ...a, programId: TOKEN_PROGRAM })),
      ...t22Accounts.map((a) => ({ ...a, programId: TOKEN_2022_PROGRAM })),
    ]

    const activeDelegates = all
      .map((item) => {
        const info = item?.account?.data?.parsed?.info
        if (!info?.delegate) return null
        return {
          tokenAccount: item.pubkey,
          mint: info.mint,
          delegate: info.delegate,
          programId: item.programId,
          delegatedUiAmount: info.delegatedAmount?.uiAmount ?? 0,
          delegatedUiString: info.delegatedAmount?.uiAmountString || '0',
          balanceUiAmount: info.tokenAmount?.uiAmount ?? 0,
        }
      })
      .filter(Boolean)

    // Enrich with live CoinGecko USD prices so users see exact USD value exposed
    let prices = {}
    if (activeDelegates.length > 0) {
      const mints = [...new Set(activeDelegates.map((d) => d.mint))].slice(0, 20)
      const priceRes = await fetchCoinGecko(
        `/onchain/simple/networks/solana/token_price/${mints.join(',')}`,
        { ttlMs: 30_000 }
      )
      prices = priceRes.ok ? priceRes.data?.data?.attributes?.token_prices || {} : {}
    }

    const enriched = activeDelegates.map((d) => {
      const priceUsd = prices[d.mint] ? Number(prices[d.mint]) : null
      const exposedAmount = Math.min(d.balanceUiAmount, d.delegatedUiAmount || d.balanceUiAmount)
      const atRiskUsd = priceUsd !== null ? exposedAmount * priceUsd : null
      return {
        ...d,
        priceUsd,
        atRiskUsd,
      }
    })

    res.json({
      address,
      totalTokenAccounts: all.length,
      activeApprovalsCount: enriched.length,
      approvals: enriched,
      rpc: SOLANA_RPC,
      attribution: 'Token pricing powered by CoinGecko API',
      checkedAt: new Date().toISOString(),
    })
  } catch (err) {
    res.status(502).json({ error: err?.message || 'Failed to query Solana RPC for token approvals.' })
  }
})

/**
 * Live Solana Market Pulse: Trending Pools + Top 24h Volume Leaders + New Pools + Live DEX Volume Dominance
 * GET /api/market/solana-pulse
 */
function mapPoolSummary(p) {
  const a = p.attributes || {}
  const mint = (p.relationships?.base_token?.data?.id || '').replace('solana_', '')
  const dex = p.relationships?.dex?.data?.id || 'solana'
  const reserveUsd = Number(a.reserve_in_usd || 0)
  const volume24hUsd = Number(a.volume_usd?.h24 || 0)
  const change24h = Number(a.price_change_percentage?.h24 || 0)
  const buys24h = Number(a.transactions?.h24?.buys || 0)
  const sells24h = Number(a.transactions?.h24?.sells || 0)
  const risk = reserveUsd < 5_000 ? 'HIGH' : reserveUsd < 50_000 ? 'MEDIUM' : 'LOW'

  return {
    poolAddress: a.address || p.id,
    mint,
    name: a.name || 'Solana Pool',
    dex,
    priceUsd: a.base_token_price_usd ? Number(a.base_token_price_usd) : null,
    reserveUsd,
    volume24hUsd,
    change24h,
    buys24h,
    sells24h,
    risk,
  }
}

app.get('/api/market/solana-pulse', async (_req, res) => {
  const [trendingRes, topVolRes, newRes] = await Promise.all([
    fetchCoinGecko('/onchain/networks/solana/trending_pools?page=1', { ttlMs: 30_000 }),
    fetchCoinGecko('/onchain/networks/solana/pools?sort=h24_volume_usd_desc&page=1', { ttlMs: 30_000 }),
    fetchCoinGecko('/onchain/networks/solana/new_pools?page=1', { ttlMs: 30_000 }),
  ])

  const trending = (trendingRes.ok ? trendingRes.data?.data || [] : []).slice(0, 12).map(mapPoolSummary)
  const topVolume = (topVolRes.ok ? topVolRes.data?.data || [] : []).slice(0, 12).map(mapPoolSummary)
  const newPools = (newRes.ok ? newRes.data?.data || [] : []).slice(0, 12).map(mapPoolSummary)

  // Compute live DEX volume dominance from top-volume pools
  const dexTotals = {}
  let totalTopVolumeUsd = 0
  for (const pool of topVolume) {
    const key = pool.dex
    dexTotals[key] = (dexTotals[key] || 0) + pool.volume24hUsd
    totalTopVolumeUsd += pool.volume24hUsd
  }
  const dexDominance = Object.entries(dexTotals)
    .map(([dex, volumeUsd]) => ({
      dex,
      volumeUsd,
      sharePct: totalTopVolumeUsd > 0 ? Number(((volumeUsd / totalTopVolumeUsd) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.volumeUsd - a.volumeUsd)
    .slice(0, 5)

  res.json({
    trending,
    topVolume,
    newPools,
    totalTopVolumeUsd,
    dexDominance,
    attribution: 'Data powered by CoinGecko API',
    checkedAt: new Date().toISOString(),
  })
})

/**
 * Live Threat Feed (Newly launched Solana DEX pools)
 */
app.get('/api/feed/live', async (_req, res) => {
  const poolsRes = await fetchCoinGecko('/onchain/networks/solana/new_pools?page=1', { ttlMs: 30_000 })
  if (!poolsRes.ok) return res.status(502).json({ error: 'Could not load live Solana pool feed.' })

  const items = (poolsRes.data?.data || []).slice(0, 14).map((p) => {
    const a = p.attributes || {}
    const mint = (p.relationships?.base_token?.data?.id || '').replace('solana_', '')
    const reserveUsd = Number(a.reserve_in_usd || 0)
    return {
      mint,
      name: a.name || 'New Pool',
      dex: p.relationships?.dex?.data?.id || 'solana',
      reserveUsd,
      change24h: Number(a.price_change_percentage?.h24 || 0),
      risk: reserveUsd < 5_000 ? 'HIGH' : reserveUsd < 25_000 ? 'MEDIUM' : 'LOW',
    }
  })
  res.json({ items, attribution: 'Data powered by CoinGecko API' })
})

/**
 * Solana Actions / Blinks spec: GET /actions.json & GET /api/actions/check
 */
app.get('/actions.json', (_req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.json({
    rules: [
      { pathPattern: '/check/**', apiPath: '/api/actions/check?mint=*' },
      { pathPattern: '/api/actions/**', apiPath: '/api/actions/**' },
    ],
  })
})

app.get('/api/actions/check', async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('X-Action-Version', '2.1.3')
  res.setHeader('X-Blockchain-Ids', 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp')

  const mint = String(req.query.mint || 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263').trim()
  let summary = 'Paste any Solana mint to run a live CoinGecko scam & rug-pull check before swapping.'
  let title = 'SolShield Pre-Swap Safety Blink'

  if (BASE58_RE.test(mint)) {
    const [td, ti] = await Promise.all([
      fetchCoinGecko(`/onchain/networks/solana/tokens/${mint}?include=top_pools`, { ttlMs: 30_000 }),
      fetchCoinGecko(`/onchain/networks/solana/tokens/${mint}/info`, { ttlMs: 60_000 }),
    ])
    if (td.ok || ti.ok) {
      const report = scoreTokenRisk({ address: mint, tokenData: td.ok ? td.data : null, tokenInfo: ti.ok ? ti.data : null })
      title = `SolShield: ${report.token.symbol} — ${report.verdict} (${report.riskScore}/100)`
      summary = `${report.recommendation} | Liq: $${Math.round(report.token.totalReserveUsd || 0).toLocaleString()} | Data powered by CoinGecko API.`
    }
  }

  res.json({
    type: 'action',
    icon: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png',
    title,
    description: summary,
    label: 'Check Another Token',
    links: {
      actions: [
        {
          label: 'Run SolShield Audit',
          href: `/api/actions/check?mint={mint}`,
          parameters: [{ name: 'mint', label: 'Enter Solana Token Mint Address', required: true }],
        },
      ],
    },
  })
})

const PORT = Number(process.env.PORT || 8788)
app.listen(PORT, '0.0.0.0', () => {
  const { hasKey, plan } = getApiConfig()
  console.log(`[SolShield Server] http://0.0.0.0:${PORT} (${hasKey ? `coingecko-${plan}` : 'geckoterminal-public-fallback'})`)
})
