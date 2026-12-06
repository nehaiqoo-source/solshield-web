;(() => {
  if (document.getElementById('solshield-floating-pill')) return

  const SOLANA_HOSTS = ['jup.ag', 'raydium.io', 'pump.fun', 'dexscreener.com', 'birdeye.so', 'orca.so', 'meteora.ag']
  const host = window.location.hostname.toLowerCase()
  const isSolanaSite = SOLANA_HOSTS.some((h) => host === h || host.endsWith(`.${h}`))
  const looksSuspicious =
    /(jup|raydium|phantom|solflare|pump|solana|airdrop|claim|verify|sync)/i.test(host) && !isSolanaSite

  if (!isSolanaSite && !looksSuspicious) return

  const style = document.createElement('style')
  style.textContent = `
    @keyframes solshield-pulse {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.4); opacity: 0.45; }
    }
    @keyframes solshield-slide-in {
      from { transform: translateY(16px); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }
    #solshield-floating-pill {
      position: fixed;
      right: 18px;
      bottom: 18px;
      z-index: 2147483647;
      font-family: system-ui, -apple-system, sans-serif;
      background: rgba(5, 8, 17, 0.94);
      color: #f8fafc;
      border: 1px solid rgba(16, 185, 129, 0.45);
      border-radius: 16px;
      padding: 10px 14px;
      box-shadow: 0 12px 35px rgba(0, 0, 0, 0.45);
      backdrop-filter: blur(12px);
      display: flex;
      align-items: center;
      gap: 10px;
      cursor: pointer;
      animation: solshield-slide-in 0.35s ease-out;
      max-width: 320px;
    }
    #solshield-dot {
      width: 10px;
      height: 10px;
      border-radius: 9999px;
      background: #10b981;
      animation: solshield-pulse 1.8s infinite;
      flex-shrink: 0;
    }
  `
  document.head.appendChild(style)

  const pill = document.createElement('div')
  pill.id = 'solshield-floating-pill'
  pill.innerHTML = `
    <span id="solshield-dot"></span>
    <div style="line-height:1.25;">
      <div id="solshield-title" style="font-size:12px;font-weight:800;">SolShield Checking...</div>
      <div id="solshield-sub" style="font-size:11px;color:#94a3b8;">Verifying domain & CoinGecko signals</div>
    </div>
  `
  document.body.appendChild(pill)

  chrome.runtime.sendMessage({ type: 'AUDIT_URL', url: window.location.href }, (resp) => {
    const dot = document.getElementById('solshield-dot')
    const title = document.getElementById('solshield-title')
    const sub = document.getElementById('solshield-sub')
    if (!dot || !title || !sub) return

    if (!resp?.ok || !resp?.data) {
      dot.style.background = '#f59e0b'
      title.textContent = 'SolShield Offline'
      sub.textContent = 'Start local SolShield server (:8788)'
      return
    }

    const { verdict, riskScore, recommendation } = resp.data
    if (verdict === 'DANGER') {
      pill.style.borderColor = 'rgba(239, 68, 68, 0.8)'
      dot.style.background = '#ef4444'
      title.textContent = `PHISHING ALERT (${riskScore}/100)`
      sub.textContent = recommendation
    } else if (verdict === 'CAUTION') {
      pill.style.borderColor = 'rgba(245, 158, 11, 0.7)'
      dot.style.background = '#f59e0b'
      title.textContent = `Caution (${riskScore}/100)`
      sub.textContent = recommendation
    } else {
      pill.style.borderColor = 'rgba(16, 185, 129, 0.6)'
      dot.style.background = '#10b981'
      title.textContent = `SolShield Verified (${riskScore}/100)`
      sub.textContent = recommendation
    }
  })

  pill.addEventListener('click', () => pill.remove())
})()
