async function sendMessageAsync(payload) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(payload, (response) => resolve(response))
  })
}

async function initPopup() {
  const badge = document.getElementById('tab-badge')
  const hostEl = document.getElementById('tab-host')
  const msgEl = document.getElementById('tab-msg')

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  const url = tab?.url || ''

  if (!url.startsWith('http')) {
    hostEl.textContent = 'Browser internal page'
    badge.textContent = 'IDLE'
    msgEl.textContent = 'Open any Solana dApp or suspicious link to scan.'
  } else {
    const resp = await sendMessageAsync({ type: 'AUDIT_URL', url })
    if (resp?.ok && resp.data) {
      const { hostname, verdict, riskScore, recommendation } = resp.data
      hostEl.textContent = hostname
      badge.textContent = `${verdict} ${riskScore}/100`
      badge.className = `badge ${verdict.toLowerCase()}`
      msgEl.textContent = recommendation
    } else {
      hostEl.textContent = new URL(url).hostname
      badge.textContent = 'OFFLINE'
      badge.className = 'badge caution'
      msgEl.textContent = 'Start SolShield server on localhost:8788 to enable live checks.'
    }
  }

  const scanBtn = document.getElementById('scan-btn')
  const mintInput = document.getElementById('mint-input')
  const tokenResult = document.getElementById('token-result')

  scanBtn.addEventListener('click', async () => {
    const mint = mintInput.value.trim()
    if (!mint) return
    tokenResult.classList.remove('hidden')
    tokenResult.textContent = 'Auditing via CoinGecko API...'
    const resp = await sendMessageAsync({ type: 'AUDIT_TOKEN', mint })
    if (!resp?.ok || !resp.data) {
      tokenResult.textContent = resp?.data?.error || resp?.error || 'Could not audit token.'
      return
    }
    const r = resp.data
    const liq = r.token?.totalReserveUsd ? `$${Math.round(r.token.totalReserveUsd).toLocaleString()}` : 'N/A'
    tokenResult.innerHTML = `
      <strong>${r.token.name} (${r.token.symbol}) — ${r.verdict} (${r.riskScore}/100)</strong><br/>
      ${r.recommendation}<br/>
      <span style="color:#94a3b8;">Liquidity: ${liq} • GT Score: ${r.token.gtScore ? Math.round(r.token.gtScore) : '—'}</span>
    `
  })
}

void initPopup()
