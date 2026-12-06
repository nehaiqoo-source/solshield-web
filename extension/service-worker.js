const DEFAULT_API = 'http://localhost:8788'

async function getApiBase() {
  const stored = await chrome.storage.local.get('solshieldApiBase')
  return stored.solshieldApiBase || DEFAULT_API
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  ;(async () => {
    try {
      const apiBase = await getApiBase()
      if (message?.type === 'AUDIT_URL') {
        const res = await fetch(`${apiBase}/api/audit/url`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: message.url }),
        })
        const data = await res.json()
        sendResponse({ ok: res.ok, data })
        return
      }
      if (message?.type === 'AUDIT_TOKEN') {
        const res = await fetch(`${apiBase}/api/audit/token/${encodeURIComponent(message.mint)}`)
        const data = await res.json()
        sendResponse({ ok: res.ok, data })
        return
      }
      sendResponse({ ok: false, error: 'Unknown message type' })
    } catch (err) {
      sendResponse({ ok: false, error: err?.message || 'SolShield API unreachable' })
    }
  })()
  return true
})
