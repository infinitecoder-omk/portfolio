// OPTIONAL: real LLM answers. Disabled unless VITE_AI_ENDPOINT is set (see .env.example).
// Works with any OpenAI-compatible /chat/completions endpoint. Every failure
// (timeout, network, bad response, rate limit) returns null, and the caller
// falls back to the built-in engine — so the chat never breaks.

import { buildKnowledgeText } from './engine';

const ENDPOINT = import.meta.env.VITE_AI_ENDPOINT;
const MODEL = import.meta.env.VITE_AI_MODEL || 'default';

export const aiEnabled = Boolean(ENDPOINT);

const SYSTEM = (knowledge) => `You are the friendly assistant on Omkar Varambale's developer portfolio website.
Answer visitors' questions about Omkar using ONLY the facts below. If something is not in the facts, say you don't know and suggest contacting him on WhatsApp or email — never invent details.
Keep replies short (max ~120 words), warm and professional. Plain text; you may use **bold** and "• " bullets. You are an AI assistant, not Omkar himself.

FACTS:
${knowledge}`;

export async function askLLM(history, question) {
  if (!aiEnabled) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.3,
        max_tokens: 350,
        messages: [
          { role: 'system', content: SYSTEM(buildKnowledgeText()) },
          ...history.slice(-6).map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text })),
          { role: 'user', content: question },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    return text || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
