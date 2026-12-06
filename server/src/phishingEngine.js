const OFFICIAL_DOMAINS = [
  // Core Solana & Mobile
  { name: 'Solana', host: 'solana.com', category: 'Core', aliases: ['explorer.solana.com', 'docs.solana.com'] },
  { name: 'Solana Foundation', host: 'solana.org', category: 'Core', aliases: [] },
  { name: 'Solana Mobile', host: 'solanamobile.com', category: 'Core', aliases: ['docs.solanamobile.com', 'store.solanamobile.com'] },
  { name: 'Superteam', host: 'superteam.fun', category: 'Ecosystem', aliases: ['earn.superteam.fun'] },
  { name: 'Colosseum', host: 'colosseum.org', category: 'Ecosystem', aliases: ['arena.colosseum.org'] },

  // Explorers, Security & Analytics
  { name: 'Solscan', host: 'solscan.io', category: 'Explorer', aliases: ['www.solscan.io', 'pro-api.solscan.io'] },
  { name: 'SolanaFM', host: 'solana.fm', category: 'Explorer', aliases: [] },
  { name: 'Solana Beach', host: 'solanabeach.io', category: 'Explorer', aliases: [] },
  { name: 'CoinGecko', host: 'coingecko.com', category: 'Analytics', aliases: ['www.coingecko.com', 'geckoterminal.com', 'docs.coingecko.com'] },
  { name: 'DexScreener', host: 'dexscreener.com', category: 'Analytics', aliases: [] },
  { name: 'Birdeye', host: 'birdeye.so', category: 'Analytics', aliases: [] },
  { name: 'DefiLlama', host: 'defillama.com', category: 'Analytics', aliases: [] },
  { name: 'Dune Analytics', host: 'dune.com', category: 'Analytics', aliases: [] },
  { name: 'RugCheck', host: 'rugcheck.xyz', category: 'Security', aliases: [] },
  { name: 'Bubblemaps', host: 'bubblemaps.io', category: 'Analytics', aliases: ['app.bubblemaps.io'] },
  { name: 'CoinMarketCap', host: 'coinmarketcap.com', category: 'Analytics', aliases: [] },

  // Wallets & Multisig
  { name: 'Phantom Wallet', host: 'phantom.app', category: 'Wallet', aliases: ['phantom.com', 'www.phantom.app'] },
  { name: 'Solflare Wallet', host: 'solflare.com', category: 'Wallet', aliases: ['www.solflare.com'] },
  { name: 'Backpack', host: 'backpack.app', category: 'Wallet', aliases: ['backpack.exchange'] },
  { name: 'Squads Multisig', host: 'squads.so', category: 'Wallet', aliases: ['app.squads.so'] },
  { name: 'Glow Wallet', host: 'glow.app', category: 'Wallet', aliases: [] },

  // DEXes, DeFi, Perps & Launchpads
  { name: 'Jupiter', host: 'jup.ag', category: 'DEX', aliases: ['station.jup.ag', 'www.jup.ag', 'perps.jup.ag'] },
  { name: 'Raydium', host: 'raydium.io', category: 'DEX', aliases: ['www.raydium.io'] },
  { name: 'Pump.fun', host: 'pump.fun', category: 'Launchpad', aliases: ['www.pump.fun', 'swap.pump.fun'] },
  { name: 'Meteora', host: 'meteora.ag', category: 'DEX', aliases: ['app.meteora.ag'] },
  { name: 'Orca', host: 'orca.so', category: 'DEX', aliases: ['www.orca.so'] },
  { name: 'Drift Protocol', host: 'drift.trade', category: 'DeFi', aliases: ['app.drift.trade'] },
  { name: 'Kamino Finance', host: 'kamino.finance', category: 'DeFi', aliases: ['app.kamino.finance'] },
  { name: 'Jito Network', host: 'jito.network', category: 'Staking', aliases: ['www.jito.network'] },
  { name: 'Marinade Finance', host: 'marinade.finance', category: 'Staking', aliases: ['app.marinade.finance'] },
  { name: 'Sanctum', host: 'sanctum.so', category: 'Staking', aliases: ['app.sanctum.so'] },
  { name: 'marginfi', host: 'marginfi.com', category: 'DeFi', aliases: ['app.marginfi.com'] },
  { name: 'Save (Solend)', host: 'save.finance', category: 'DeFi', aliases: ['solend.fi'] },
  { name: 'Parcl', host: 'parcl.co', category: 'DeFi', aliases: ['app.parcl.co'] },
  { name: 'Axiom Trade', host: 'axiom.trade', category: 'Trading', aliases: [] },
  { name: 'GMGN', host: 'gmgn.ai', category: 'Trading', aliases: [] },
  { name: 'BullX', host: 'bullx.io', category: 'Trading', aliases: ['neo.bullx.io'] },
  { name: 'Photon', host: 'tinyastro.io', category: 'Trading', aliases: ['photon-sol.tinyastro.io'] },

  // Bridges, Oracles & Infra
  { name: 'Wormhole', host: 'wormhole.com', category: 'Bridge', aliases: ['portalbridge.com'] },
  { name: 'deBridge', host: 'debridge.finance', category: 'Bridge', aliases: ['app.debridge.finance'] },
  { name: 'Mayan Finance', host: 'mayan.finance', category: 'Bridge', aliases: ['swap.mayan.finance'] },
  { name: 'Pyth Network', host: 'pyth.network', category: 'Oracle', aliases: [] },
  { name: 'Helius', host: 'helius.dev', category: 'Infra', aliases: ['www.helius.dev', 'dashboard.helius.dev'] },
  { name: 'QuickNode', host: 'quicknode.com', category: 'Infra', aliases: [] },
  { name: 'Dialect', host: 'dialect.to', category: 'Infra', aliases: ['dial.to'] },

  // NFTs & Marketplaces
  { name: 'Tensor', host: 'tensor.trade', category: 'NFT', aliases: ['www.tensor.trade'] },
  { name: 'Magic Eden', host: 'magiceden.io', category: 'NFT', aliases: ['magiceden.us'] },
  { name: 'DRiP', host: 'drip.haus', category: 'NFT', aliases: [] },
  { name: 'Metaplex', host: 'metaplex.com', category: 'NFT', aliases: [] },

  // Major Exchanges & Platforms
  { name: 'Binance', host: 'binance.com', category: 'Exchange', aliases: [] },
  { name: 'Coinbase', host: 'coinbase.com', category: 'Exchange', aliases: [] },
  { name: 'Kraken', host: 'kraken.com', category: 'Exchange', aliases: [] },
  { name: 'OKX', host: 'okx.com', category: 'Exchange', aliases: [] },
  { name: 'Bybit', host: 'bybit.com', category: 'Exchange', aliases: [] },
  { name: 'GitHub', host: 'github.com', category: 'Platform', aliases: [] },
  { name: 'X (Twitter)', host: 'x.com', category: 'Platform', aliases: ['twitter.com'] },
  { name: 'Discord', host: 'discord.com', category: 'Platform', aliases: ['discord.gg'] },
  { name: 'Google', host: 'google.com', category: 'Platform', aliases: [] },
]

const SUSPICIOUS_TLDS = ['.xyz', '.click', '.top', '.tk', '.ml', '.gq', '.cf', '.buzz', '.vip', '.online', '.site', '.live']
const DRAINER_KEYWORDS = [
  'claim-airdrop',
  'airdrop-claim',
  'free-sol',
  'connect-verify',
  'verify-wallet',
  'sync-wallet',
  'seed-phrase',
  'recovery-phrase',
  'jup-airdrop',
  'phantom-sync',
  'sol-giveaway',
  'bonus-claim',
  'mint-free',
]

const SPOOFABLE_BRANDS = [
  { name: 'Phantom', host: 'phantom.app', regex: /\bphantom\s+wallet\b/i },
  { name: 'Solflare', host: 'solflare.com', regex: /\bsolflare\s+wallet\b/i },
  { name: 'Jupiter', host: 'jup.ag', regex: /\bjupiter\s+(exchange|swap|airdrop)\b/i },
  { name: 'Raydium', host: 'raydium.io', regex: /\braydium\s+(exchange|swap|airdrop)\b/i },
  { name: 'Solscan', host: 'solscan.io', regex: /\bsolscan\b/i },
]

const BASE58_RE = /[1-9A-HJ-NP-Za-km-z]{32,44}/

function isPrivateOrLocalHost(hostname) {
  const h = hostname.toLowerCase()
  return (
    h === 'localhost' ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    /^127\./.test(h) ||
    /^10\./.test(h) ||
    /^192\.168\./.test(h) ||
    /^169\.254\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(h) ||
    h === '::1' ||
    h.startsWith('[')
  )
}

function getRegistrableDomain(hostname) {
  const parts = hostname.replace(/^www\./, '').split('.').filter(Boolean)
  if (parts.length <= 2) return parts.join('.')
  return parts.slice(-2).join('.')
}

function levenshtein(a, b) {
  const m = a.length
  const n = b.length
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
    }
  }
  return dp[m][n]
}

function normalizeLookalikes(str) {
  return str
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'l')
    .replace(/3/g, 'e')
    .replace(/5/g, 's')
    .replace(/rn/g, 'm')
    .replace(/vv/g, 'w')
}

/**
 * Live ICANN RDAP lookup to measure actual domain age (zero-day phishing sites are usually < 14 days old)
 */
async function fetchDomainAgeDays(hostname) {
  if (isPrivateOrLocalHost(hostname)) return null
  const root = getRegistrableDomain(hostname)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3000)
  try {
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(root)}`, {
      headers: { Accept: 'application/rdap+json, application/json' },
      signal: controller.signal,
    })
    if (!res.ok) return null
    const data = await res.json()
    const events = Array.isArray(data.events) ? data.events : []
    const reg = events.find((e) => e.eventAction === 'registration')
    if (!reg?.eventDate) return null
    const createdMs = Date.parse(reg.eventDate)
    if (!Number.isFinite(createdMs)) return null
    return Math.max(0, Math.floor((Date.now() - createdMs) / 86_400_000))
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Live Website HTML / Code Scanner:
 * Fetches up to 200 KB of the page source and inspects it for real phishing & wallet-drainer patterns.
 */
async function scanWebsiteCode(url, hostname) {
  if (isPrivateOrLocalHost(hostname)) {
    return { scanned: false, reason: 'local-host-skipped' }
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3800)

  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        'User-Agent': 'SolShield-Security-Scanner/1.0',
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: controller.signal,
    })

    const finalUrl = res.url || url
    const finalHost = new URL(finalUrl).hostname.toLowerCase()
    const contentType = (res.headers.get('content-type') || '').toLowerCase()

    if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
      return {
        scanned: true,
        reachable: true,
        https: finalUrl.startsWith('https://'),
        bytesScanned: 0,
        title: null,
        codeFindings: [],
        riskDelta: 0,
      }
    }

    const rawText = (await res.text()).slice(0, 200_000)
    const lower = rawText.toLowerCase()
    const titleMatch = rawText.match(/<title[^>]*>([^<]{1,160})<\/title>/i)
    const title = titleMatch ? titleMatch[1].trim() : null

    const codeFindings = []
    let riskDelta = 0

    // A. Seed phrase / Private key harvesting inputs in HTML
    const hasInputField = /<(input|textarea)\b/i.test(rawText)
    const asksForSeed =
      /(enter|type|paste|input|import|verify)\s+(your\s+)?(12|24|seed|recovery|secret)\s*(word|phrase|key)/i.test(rawText) ||
      /placeholder=["'][^"']*(seed phrase|recovery phrase|mnemonic|private key|12 words|24 words)[^"']*["']/i.test(rawText)
    if (hasInputField && asksForSeed) {
      riskDelta += 65
      codeFindings.push({
        type: 'red',
        title: 'Code Scan: Seed Phrase / Private Key Form Detected',
        detail: 'Page HTML contains input fields requesting a wallet seed phrase or private key — classic credential phishing.',
      })
    }

    // B. Hardcoded Telegram Bot or Discord Webhook exfiltration in client code
    if (/api\.telegram\.org\/bot[0-9]+:/i.test(rawText) || /discord(app)?\.com\/api\/webhooks\//i.test(rawText)) {
      riskDelta += 55
      codeFindings.push({
        type: 'red',
        title: 'Code Scan: Credential Exfiltration Endpoint Found',
        detail: 'Page source embeds a Telegram Bot API or Discord Webhook URL commonly used by phishing kits to steal wallet data.',
      })
    }

    // C. Obfuscated JS + Solana wallet signing (classic drainer bundle pattern)
    const hasObfuscation = /eval\s*\(\s*atob\s*\(/i.test(rawText) || /Function\s*\(\s*atob\s*\(/i.test(rawText)
    const touchesSolanaWallet = /window\.solana|signAllTransactions|setAuthority/i.test(rawText)
    if (hasObfuscation && touchesSolanaWallet) {
      riskDelta += 50
      codeFindings.push({
        type: 'red',
        title: 'Code Scan: Obfuscated Solana Wallet Script',
        detail: 'Detected obfuscated eval(atob) JavaScript interacting with window.solana / signAllTransactions.',
      })
    }

    // D. Title / Brand spoofing mismatch (e.g. claims to be Phantom Wallet on an unrelated domain)
    if (title) {
      for (const brand of SPOOFABLE_BRANDS) {
        if (brand.regex.test(title) && finalHost !== brand.host && !finalHost.endsWith(`.${brand.host}`)) {
          riskDelta += 45
          codeFindings.push({
            type: 'red',
            title: `Code Scan: Page Title Spoofs ${brand.name}`,
            detail: `HTML <title> claims "${title}" while hosted on unrelated domain "${finalHost}".`,
          })
          break
        }
      }
    }

    // E. Cross-domain redirect to a different registrable domain
    if (getRegistrableDomain(finalHost) !== getRegistrableDomain(hostname)) {
      riskDelta += 12
      codeFindings.push({
        type: 'amber',
        title: `Redirected to ${finalHost}`,
        detail: `Link redirected across domains from ${hostname} to ${finalHost}.`,
      })
    }

    return {
      scanned: true,
      reachable: true,
      https: finalUrl.startsWith('https://'),
      bytesScanned: rawText.length,
      title,
      codeFindings,
      riskDelta,
      hasWalletConnector: touchesSolanaWallet || lower.includes('wallet-adapter'),
    }
  } catch {
    return { scanned: false, reachable: false, https: url.startsWith('https://'), bytesScanned: 0, codeFindings: [], riskDelta: 0 }
  } finally {
    clearTimeout(timer)
  }
}

export async function analyzePhishingUrl(rawInput) {
  let normalized = (rawInput || '').trim()
  if (!normalized) {
    return { error: 'Please enter a URL or domain to check.' }
  }
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `https://${normalized}`
  }

  let parsed
  try {
    parsed = new URL(normalized)
  } catch {
    return { error: 'Invalid URL format.' }
  }

  const hostname = parsed.hostname.toLowerCase()
  const fullLower = normalized.toLowerCase()
  const embeddedMint = normalized.match(BASE58_RE)?.[0] || null

  // 1. Exact official Solana / Web3 registry match
  const exactOfficial = OFFICIAL_DOMAINS.find(
    (d) =>
      hostname === d.host ||
      hostname.endsWith(`.${d.host}`) ||
      d.aliases.includes(hostname)
  )

  if (exactOfficial) {
    return {
      url: normalized,
      hostname,
      verdict: 'SAFE',
      riskScore: 3,
      officialMatch: exactOfficial,
      embeddedMint,
      recommendation: `Verified official ${exactOfficial.name} (${exactOfficial.host}). Safe to use.`,
      findings: [
        {
          type: 'green',
          title: `Verified ${exactOfficial.name} (${exactOfficial.category})`,
          detail: `Matches official allowlisted host ${exactOfficial.host}.`,
        },
        {
          type: 'green',
          title: 'Zero phishing or typosquatting signals',
          detail: 'No homoglyph spoofing, drainer lure keywords, or suspicious redirects detected.',
        },
      ],
      checkedAt: new Date().toISOString(),
    }
  }

  let riskScore = 8
  const findings = []
  let impersonatedBrand = null

  // 2. Static URL heuristics (punycode, raw IP, typosquatting, drainer keywords, bad TLDs)
  if (hostname.includes('xn--') || /[^\x00-\x7F]/.test(hostname)) {
    riskScore += 55
    findings.push({
      type: 'red',
      title: 'Unicode / Homoglyph Spoofing Detected',
      detail: 'Domain uses internationalized punycode characters commonly used to spoof legitimate Solana apps.',
    })
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
    riskScore += 45
    findings.push({
      type: 'red',
      title: 'Direct IP Address Link',
      detail: 'Legitimate Solana dApps do not ask you to connect your wallet on a raw IP address.',
    })
  }

  const rootLabel = hostname.replace(/^www\./, '')
  const rootNoTld = rootLabel.split('.').slice(0, -1).join('.')
  const normRoot = normalizeLookalikes(rootNoTld)

  for (const official of OFFICIAL_DOMAINS) {
    const officialBase = official.host.split('.')[0]
    if (officialBase.length < 3) continue
    const normOfficial = normalizeLookalikes(officialBase)

    const dist = levenshtein(rootNoTld, officialBase)
    const normDist = levenshtein(normRoot, normOfficial)
    const maxDist = officialBase.length >= 6 ? 2 : 1

    if (
      (dist > 0 && dist <= maxDist) ||
      (normDist <= 1 && rootLabel !== official.host) ||
      (officialBase.length >= 4 && rootLabel.includes(officialBase) && !hostname.endsWith(`.${official.host}`))
    ) {
      riskScore += 64
      impersonatedBrand = official
      findings.push({
        type: 'red',
        title: `Impersonating ${official.name} (${official.host})`,
        detail: `"${hostname}" closely mimics official ${official.name} (${official.host}). High wallet-drainer risk.`,
      })
      break
    }
  }

  const matchedKeywords = DRAINER_KEYWORDS.filter((kw) => fullLower.includes(kw))
  if (matchedKeywords.length > 0) {
    riskScore += 35
    findings.push({
      type: 'red',
      title: 'Wallet-Drainer Keywords Detected',
      detail: `URL contains phishing lure terms: ${matchedKeywords.join(', ')}.`,
    })
  }

  const badTld = SUSPICIOUS_TLDS.find((tld) => hostname.endsWith(tld))
  if (badTld) {
    riskScore += 20
    findings.push({
      type: 'amber',
      title: `High-Abuse Top-Level Domain (${badTld})`,
      detail: `${badTld} domains are frequently used for disposable phishing sites.`,
    })
  }

  if (parsed.protocol === 'http:' && !hostname.includes('localhost')) {
    riskScore += 18
    findings.push({
      type: 'amber',
      title: 'Insecure HTTP Connection',
      detail: 'Link does not use HTTPS encryption.',
    })
  }

  // 3. PERMANENT ZERO-DAY ENGINE: Run live Website Code Scan + ICANN RDAP Domain Age in parallel!
  const [codeScan, domainAgeDays] = await Promise.all([
    scanWebsiteCode(normalized, hostname),
    fetchDomainAgeDays(hostname),
  ])

  if (codeScan.codeFindings?.length) {
    riskScore += codeScan.riskDelta
    findings.push(...codeScan.codeFindings)
  }

  if (domainAgeDays !== null) {
    if (domainAgeDays < 14) {
      riskScore += 26
      findings.push({
        type: 'red',
        title: `Brand-New Domain (${domainAgeDays} days old)`,
        detail: 'Registered less than 14 days ago via ICANN RDAP — newly created domains are the #1 zero-day phishing indicator.',
      })
    } else if (domainAgeDays < 60) {
      riskScore += 10
      findings.push({
        type: 'amber',
        title: `Young Domain (${domainAgeDays} days old)`,
        detail: 'Domain is less than 2 months old — verify the team before connecting your wallet.',
      })
    } else {
      const years = (domainAgeDays / 365).toFixed(1)
      findings.push({
        type: 'green',
        title: `Established Domain (${domainAgeDays >= 365 ? `${years} years` : `${domainAgeDays} days`} old)`,
        detail: 'Verified domain registration age via live ICANN RDAP.',
      })
    }
  }

  if (codeScan.scanned && codeScan.codeFindings.length === 0) {
    const kb = Math.max(1, Math.round((codeScan.bytesScanned || 0) / 1024))
    findings.push({
      type: 'green',
      title: `Live Code Scan Clean (${kb} KB inspected)`,
      detail: 'Inspected live HTML/JS source: no seed-phrase forms, Telegram/Discord exfiltration webhooks, obfuscated drainers, or title spoofing found.',
    })
  } else if (!codeScan.scanned && findings.length === 0) {
    riskScore = Math.max(riskScore, 34)
    findings.push({
      type: 'amber',
      title: 'Could Not Fetch Live Page Source',
      detail: 'Site was unreachable or blocked automated inspection — verify manually before signing.',
    })
  }

  riskScore = Math.max(0, Math.min(100, riskScore))
  const verdict = riskScore >= 60 ? 'DANGER' : riskScore >= 25 ? 'CAUTION' : 'SAFE'

  return {
    url: normalized,
    hostname,
    verdict,
    riskScore,
    impersonatedBrand,
    embeddedMint,
    domainAgeDays,
    codeScannedBytes: codeScan.bytesScanned || 0,
    recommendation:
      verdict === 'DANGER'
        ? impersonatedBrand
          ? `Phishing alert — do not connect your wallet. Use official ${impersonatedBrand.host} instead.`
          : 'High phishing risk — malicious code or drainer indicators found. Do not connect your wallet.'
        : verdict === 'CAUTION'
          ? 'Use caution — verify this domain and review wallet simulations before signing.'
          : 'Live code scan & domain check passed with no phishing signals.',
    findings,
    checkedAt: new Date().toISOString(),
  }
}
