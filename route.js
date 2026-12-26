import { NextResponse } from 'next/server';
import { makeSystemPrompt, normalizeModelResult, validateMessages } from '../../../lib/core.js';

export const runtime = 'nodejs';

export async function POST(request) {
  try {
    const body = await request.json();
    const checked = validateMessages(body?.messages);
    if (!checked.ok) return NextResponse.json({ error: checked.error }, { status: 400 });

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'AI connection is not configured yet. Add OPENAI_API_KEY to the server environment, then restart the app.' }, { status: 503 });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    let response;
    try {
      response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          temperature: 0.4,
          response_format: { type: 'json_object' },
          messages: [{ role: 'system', content: makeSystemPrompt() }, ...checked.messages]
        }),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      const status = response.status;
      return NextResponse.json({ error: status === 401 ? 'AI provider key is invalid. Check the server configuration.' : status === 429 ? 'AI usage limit reached. Please try again later.' : 'The AI service could not complete this request. Please try again.' }, { status: status === 429 ? 429 : 502 });
    }
    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;
    if (typeof content !== 'string') throw new Error('The AI returned an empty response.');
    const result = normalizeModelResult(JSON.parse(content));
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error?.name === 'AbortError') return NextResponse.json({ error: 'The AI request took too long. Please try again.' }, { status: 504 });
    return NextResponse.json({ error: error?.message || 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
