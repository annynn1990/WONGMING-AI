// Server-side Gemini chat proxy for Wongming AI.
// Required Vercel environment variable: GEMINI_API_KEY.
// Optional: GEMINI_MODEL (default: gemini-3.8-flash), CHAT_ALLOWED_HOSTS.
const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT = 24;
const requestHits = new Map();

function hostOf(value) {
  try { return new URL(value).host.toLowerCase(); } catch (error) { return ''; }
}
function clientIp(req) {
  return (req.headers['x-forwarded-for'] || '').split(',')[0].trim()
    || (req.socket && req.socket.remoteAddress) || 'unknown';
}
function isRateLimited(req) {
  const ip = clientIp(req), now = Date.now();
  let entry = requestHits.get(ip);
  if (!entry || now > entry.resetAt) {
    entry = { count: 0, resetAt: now + RATE_WINDOW_MS };
    requestHits.set(ip, entry);
  }
  entry.count += 1;
  if (requestHits.size > 5000) {
    for (const [key, value] of requestHits) if (now > value.resetAt) requestHits.delete(key);
  }
  return entry.count > RATE_LIMIT;
}
function isAllowedOrigin(req) {
  const self = String(req.headers.host || '').toLowerCase();
  const configured = (process.env.CHAT_ALLOWED_HOSTS || 'wongmingempire.com,www.wongmingempire.com,annynn1990.github.io')
    .split(',').map(value => value.trim().toLowerCase()).filter(Boolean);
  const allowed = new Set([self, ...configured]);
  const sources = [req.headers.origin, req.headers.referer].filter(Boolean);
  return sources.some(source => allowed.has(hostOf(source)));
}
function extractOutputText(payload) {
  if (payload && typeof payload.output_text === 'string' && payload.output_text.trim()) {
    return payload.output_text.trim();
  }
  const parts = [];
  const steps = Array.isArray(payload && payload.steps) ? payload.steps : [];
  for (const step of steps) {
    if (step && step.type === 'model_output' && Array.isArray(step.content)) {
      for (const part of step.content) {
        if (part && part.type === 'text' && typeof part.text === 'string') parts.push(part.text);
      }
    }
  }
  return parts.join('').trim();
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  // The widget is hosted on GitHub Pages but this API runs on Vercel.
  // Explicitly allow the trusted forum / GitHub Pages origins for browser CORS.
  const requestOrigin = String(req.headers.origin || '');
  const allowedOrigin = isAllowedOrigin(req) ? requestOrigin : '';
  if (allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
  }

  if (req.method === 'OPTIONS') {
    if (!allowedOrigin) {
      res.status(403).json({ error: 'Forbidden origin' });
      return;
    }
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Max-Age', '86400');
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!isAllowedOrigin(req)) {
    res.status(403).json({ error: 'Forbidden origin' });
    return;
  }
  if (isRateLimited(req)) {
    res.setHeader('Retry-After', '60');
    res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    return;
  }

  try {
    const body = req.body || {};
    const messages = Array.isArray(body.messages) ? body.messages : [];
    if (!messages.length) {
      res.status(400).json({ error: 'messages is required' });
      return;
    }

    const safeMessages = messages.slice(-12).map(message => ({
      role: ['system', 'user', 'assistant'].includes(message && message.role) ? message.role : 'user',
      content: String((message && message.content) || '').slice(0, 6000)
    }));
    const systemInstruction = safeMessages.filter(message => message.role === 'system')
      .map(message => message.content).join('\n\n').slice(0, 12000);
    const conversation = safeMessages.filter(message => message.role !== 'system')
      .map(message => (message.role === 'assistant' ? '虛擬導覽員' : '訪客') + '：' + message.content)
      .join('\n\n').slice(-22000);
    if (!conversation) {
      res.status(400).json({ error: 'conversation input is empty' });
      return;
    }

    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
        'Api-Revision': '2026-05-20'
      },
      body: JSON.stringify({
        model: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
        system_instruction: systemInstruction,
        input: conversation,
        store: false,
        generation_config: { temperature: 0.4 }
      })
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = payload && payload.error && payload.error.message;
      res.status(response.status).json({ error: detail || ('Gemini API returned HTTP ' + response.status) });
      return;
    }
    const answer = extractOutputText(payload);
    if (!answer) {
      res.status(502).json({ error: 'Gemini returned no readable text.' });
      return;
    }
    res.status(200).json({ text: answer, model: process.env.GEMINI_MODEL || 'gemini-3.8-flash' });
  } catch (error) {
    console.error('[Wongming Gemini] request failed:', error && error.message || error);
    res.status(500).json({ error: 'Gemini request failed. Please try again.' });
  }
}
