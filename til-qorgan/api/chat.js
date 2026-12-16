// Vercel serverless function (optional). Set GROQ_API_KEY in Vercel → Settings → Environment Variables.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    let messages = Array.isArray(body && body.messages) ? body.messages : [];
    messages = messages
      .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .slice(-12)
      .map(m => ({ role: m.role, content: m.content.slice(0, 6000) }));
    if (!messages.length || messages[0].role !== 'user') return res.status(400).json({ error: 'bad input' });
    const token = process.env.GROQ_API_KEY;
    if (!token) return res.status(503).json({ error: 'no GROQ_API_KEY' });
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ model: 'llama-3.3-70b-versatile', messages, max_tokens: 700, temperature: 0.4 })
    });
    if (!r.ok) return res.status(502).json({ error: 'groq ' + r.status });
    const j = await r.json();
    const text = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    return res.status(200).json({ text: (text || '').trim() });
  } catch (e) {
    return res.status(500).json({ error: 'server' });
  }
}
