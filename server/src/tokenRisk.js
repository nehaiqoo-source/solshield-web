const OFFICIAL_SOLANA_MINTS = {
  SOL: 'So11111111111111111111111111111111111111112',
  WSOL: 'So11111111111111111111111111111111111111112',
  USDC: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  USDT: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
  JUP: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
  BONK: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  WIF: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
  PYTH: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3',
  RAY: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',
  ORCA: 'orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE',
  SKR: 'SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3',
}

function num(v, fallback = null) {
  if (v === null || v === undefined || v === '') return fallback
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}

export function scoreTokenRisk({
  address,
  tokenData,
  tokenInfo,
  topHolders,
  liquidityEvents,
  trades,
  ohlcv,
  endpointsUsed = [],
}) {
  const dataAttr = tokenData?.data?.attributes || {}
  const infoAttr = tokenInfo?.data?.attributes || {}

  const name = infoAttr.name || dataAttr.name || 'Unknown Token'
  const symbol = (infoAttr.symbol || dataAttr.symbol || '???').toUpperCase()
  const imageUrl = infoAttr.image_url || dataAttr.image_url || null
  const coingeckoId = infoAttr.coingecko_coin_id || dataAttr.coingecko_coin_id || null

  const priceUsd = num(dataAttr.price_usd)
  const fdvUsd = num(dataAttr.fdv_usd)
  const marketCapUsd = num(dataAttr.market_cap_usd)
  const totalReserveUsd = num(dataAttr.total_reserve_in_usd)
  const volume24hUsd = num(dataAttr.volume_usd?.h24)
  const gtScore = num(infoAttr.gt_score)
  const launchpad = infoAttr.launchpad_details || dataAttr.launchpad_details || null

  const includedPools = Array.isArray(tokenData?.included)
    ? tokenData.included
        .filter((i) => i.type === 'pool')
        .map((p) => ({
          address: p.attributes?.address || p.id?.replace('solana_', ''),
          name: p.attributes?.name || 'Pool',
          dex: p.relationships?.dex?.data?.id || 'solana',
          reserveUsd: num(p.attributes?.reserve_in_usd, 0),
          volume24hUsd: num(p.attributes?.volume_usd?.h24, 0),
          priceChange24h: num(p.attributes?.price_change_percentage?.h24, 0),
        }))
    : []
  const topPool = includedPools[0] || null

  const distTop10 = num(infoAttr.holders?.distribution_percentage?.top_10)
  const holdersList = Array.isArray(topHolders?.data?.attributes?.holders)
    ? topHolders.data.attributes.holders
    : []
  const top10Pct =
    distTop10 ??
    (holdersList.length > 0
      ? holdersList.slice(0, 10).reduce((s, h) => s + (num(h.percentage, 0) || 0), 0)
      : null)

  const liqEvents = Array.isArray(liquidityEvents?.data) ? liquidityEvents.data : []
  const removeEvents = liqEvents.filter((e) => (e.attributes?.kind || '').toLowerCase() === 'remove')
  const removedLiquidityUsd = removeEvents.reduce((s, e) => s + (num(e.attributes?.volume_in_usd, 0) || 0), 0)

  const tradeList = Array.isArray(trades?.data) ? trades.data : []
  const buys = tradeList.filter((t) => (t.attributes?.kind || '').toLowerCase() === 'buy').length
  const sells = tradeList.filter((t) => (t.attributes?.kind || '').toLowerCase() === 'sell').length

  let riskScore = 15
  const findings = []

  const officialMint = OFFICIAL_SOLANA_MINTS[symbol]
  if (officialMint && officialMint !== address) {
    riskScore += 58
    findings.push({
      type: 'red',
      title: `Fake ${symbol} Impersonator Token`,
      detail: `Mint does not match official ${symbol} (${officialMint.slice(0, 6)}...${officialMint.slice(-4)}).`,
    })
  }

  if (coingeckoId) {
    riskScore -= 12
    findings.push({
      type: 'green',
      title: 'Verified CoinGecko Listing',
      detail: `Matched CoinGecko ID "${coingeckoId}".`,
    })
  } else {
    riskScore += 14
    findings.push({
      type: 'amber',
      title: 'Unlisted Long-Tail Token',
      detail: 'Not in the verified CoinGecko main directory yet.',
    })
  }

  const effectiveLiq = totalReserveUsd ?? topPool?.reserveUsd ?? null
  if (effectiveLiq !== null) {
    if (effectiveLiq < 2_500) {
      riskScore += 32
      findings.push({
        type: 'red',
        title: 'Critically Thin Liquidity',
        detail: `Only $${Math.round(effectiveLiq).toLocaleString()} in reserves — high rug-pull & slippage trap risk.`,
      })
    } else if (effectiveLiq < 25_000) {
      riskScore += 14
      findings.push({
        type: 'amber',
        title: 'Low Pool Liquidity',
        detail: `$${Math.round(effectiveLiq).toLocaleString()} total reserves.`,
      })
    } else if (effectiveLiq >= 250_000) {
      riskScore -= 8
      findings.push({
        type: 'green',
        title: 'Deep Onchain Liquidity',
        detail: `$${Math.round(effectiveLiq).toLocaleString()} total reserves across Solana DEXes.`,
      })
    }
  }

  if (removeEvents.length >= 2 && removedLiquidityUsd > 5_000) {
    riskScore += 28
    findings.push({
      type: 'red',
      title: 'Active Liquidity Drain Detected',
      detail: `${removeEvents.length} LP removals totaling $${Math.round(removedLiquidityUsd).toLocaleString()}.`,
    })
  }

  if (top10Pct !== null) {
    if (top10Pct >= 70) {
      riskScore += 26
      findings.push({
        type: 'red',
        title: 'Extreme Whale Concentration',
        detail: `Top 10 holders control ${top10Pct.toFixed(1)}% of total supply.`,
      })
    } else if (top10Pct >= 45) {
      riskScore += 12
      findings.push({
        type: 'amber',
        title: 'High Top-10 Holder Share',
        detail: `Top 10 wallets hold ${top10Pct.toFixed(1)}% of supply.`,
      })
    } else {
      riskScore -= 5
      findings.push({
        type: 'green',
        title: 'Healthy Holder Spread',
        detail: `Top 10 holders own ${top10Pct.toFixed(1)}% of supply.`,
      })
    }
  }

  if (gtScore !== null) {
    if (gtScore < 35) {
      riskScore += 20
      findings.push({ type: 'red', title: `Low GT Score (${Math.round(gtScore)}/100)`, detail: 'Weak onchain trust signals.' })
    } else if (gtScore >= 75) {
      riskScore -= 8
      findings.push({ type: 'green', title: `High GT Score (${Math.round(gtScore)}/100)`, detail: 'Strong pool, transaction & metadata score.' })
    }
  }

  if (launchpad && launchpad.completed === false) {
    riskScore += 12
    findings.push({
      type: 'amber',
      title: 'Un-graduated Launchpad Curve',
      detail: `Bonding curve ${launchpad.graduation_percentage ?? '?'}% graduated.`,
    })
  }

  riskScore = Math.max(0, Math.min(100, Math.round(riskScore)))
  const verdict = riskScore >= 60 ? 'DANGER' : riskScore >= 30 ? 'CAUTION' : 'SAFE'

  // Parse 24h hourly close prices from CoinGecko OHLCV ([timestamp, open, high, low, close, volume])
  const rawOhlcv = Array.isArray(ohlcv?.data?.attributes?.ohlcv_list)
    ? ohlcv.data.attributes.ohlcv_list
    : []
  const sparkline = rawOhlcv
    .slice()
    .reverse()
    .map((row) => ({ t: Number(row[0]), price: Number(row[4]) }))
    .filter((p) => Number.isFinite(p.price) && p.price > 0)

  const topHoldersPreview = holdersList.slice(0, 5).map((h) => ({
    address: h.address || '',
    label: h.label || null,
    percentage: Number((num(h.percentage, 0) || 0).toFixed(2)),
  }))

  return {
    address,
    verdict,
    riskScore,
    recommendation:
      verdict === 'DANGER'
        ? 'HIGH RUG / SCAM RISK — Do not swap or approve spending on this token.'
        : verdict === 'CAUTION'
          ? 'Proceed with caution — unverified or volatile long-tail token.'
          : 'No critical scam or rug signals found. Always verify swap slippage.',
    token: {
      name,
      symbol,
      imageUrl,
      coingeckoId,
      priceUsd,
      fdvUsd,
      marketCapUsd,
      totalReserveUsd: effectiveLiq,
      volume24hUsd,
      priceChange24h: topPool?.priceChange24h ?? null,
      gtScore,
      topPool,
    },
    holders: {
      top10Pct: top10Pct !== null ? Number(top10Pct.toFixed(1)) : null,
      topHoldersPreview,
    },
    sparkline,
    activity: { recentBuys: buys, recentSells: sells, liquidityRemovalsCount: removeEvents.length, removedLiquidityUsd: Math.round(removedLiquidityUsd) },
    endpointsUsed,
    findings,
    attribution: 'Data powered by CoinGecko API',
    checkedAt: new Date().toISOString(),
  }
}
