'use client';

import { useEffect, useRef, useState } from 'react';

const starterIdeas = [
  'Mujhe apne business ke liye Instagram banner ka prompt chahiye.',
  'Create a study plan for my economics exam.',
  'Add search and filters to my existing app.'
];

export default function Home() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), [messages, busy, result]);

  async function send(text = input) {
    const content = text.trim();
    if (!content || busy) return;
    const next = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const response = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Request failed.');
      setMessages([...next, { role: 'assistant', content: data.message }]);
      if (data.status === 'complete') setResult(data);
    } catch (e) {
      setError(e.message || 'Connection error. Please try again.');
      // Keep the user's message in the conversation so retry does not lose it.
      setMessages(next.slice(0, -1));
      setInput(content);
    } finally {
      setBusy(false);
    }
  }

  async function copyPrompt() {
    if (!result?.prompt) return;
    try {
      await navigator.clipboard.writeText(result.prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError('Clipboard access was blocked. Select and copy the prompt manually.');
    }
  }

  function restart() {
    setMessages([]); setInput(''); setResult(null); setError(''); setCopied(false);
  }

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="PromptPilot home"><span className="brand-mark">P</span><span>PromptPilot</span></a>
        <span className="beta">EARLY ACCESS</span>
      </header>
      <section className="hero" id="top">
        <div className="eyebrow"><span className="spark">✦</span> YOUR IDEA, BETTER PROMPTED</div>
        <h1>Prompts start with <span>your idea.</span></h1>
        <p className="subhead">Explain what you want in your own words. PromptPilot helps shape it into a clear prompt for the AI tool you choose.</p>
      </section>

      <section className="workspace" aria-label="Prompt builder">
        <div className="workspace-head"><div><span className="live-dot"/> <strong>Prompt builder</strong></div><button className="reset" onClick={restart} disabled={busy || (!messages.length && !result)}>↻ Start over</button></div>
        <div className="chat-area" aria-live="polite">
          {messages.length === 0 && !result && <div className="welcome"><div className="bot-icon">✦</div><h2>What are you trying to do?</h2><p>Describe your goal naturally. You don't need to know prompt engineering.</p><div className="suggestions">{starterIdeas.map((idea) => <button key={idea} onClick={() => send(idea)} disabled={busy}>{idea}<span>↗</span></button>)}</div></div>}
          {messages.map((m, i) => <div key={i} className={`message ${m.role}`}><div className="avatar">{m.role === 'user' ? 'You' : '✦'}</div><div className="bubble">{m.content}</div></div>)}
          {busy && <div className="message assistant"><div className="avatar">✦</div><div className="bubble typing"><i/><i/><i/> <span>Understanding your goal…</span></div></div>}
          {result && <div className="result-card"><div className="result-top"><div><span className="result-label">YOUR READY-TO-USE PROMPT</span><h3>{result.category} prompt</h3></div><div className="score"><strong>{result.score}</strong><span>/100</span><small>Clarity estimate</small></div></div><p className="score-note">This score estimates how completely your request is described. It does not measure factual accuracy.</p><pre className="prompt-text">{result.prompt || 'No prompt was generated for this request.'}</pre>{result.assumptions?.length > 0 && <div className="assumptions"><strong>Assumptions used</strong><ul>{result.assumptions.map((a, i) => <li key={i}>{a}</li>)}</ul></div>}<div className="result-actions"><button className="primary" onClick={copyPrompt} disabled={!result.prompt}>{copied ? '✓ Copied' : 'Copy prompt'}</button><button className="secondary" onClick={restart}>Create another</button></div></div>}
          <div ref={bottomRef}/>
        </div>
        {error && <div className="error" role="alert">{error}</div>}
        <form className="composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} placeholder="Tell PromptPilot what you want to achieve…" rows={2} maxLength={4000} disabled={busy}/>
          <div className="composer-foot"><span>Enter to send · Shift + Enter for a new line</span><button className="send" type="submit" disabled={busy || !input.trim()} aria-label="Send message">↑</button></div>
        </form>
      </section>
      <footer><span>PromptPilot</span><span>Built to help you ask better questions.</span><span>Your prompt. Your choice of AI.</span></footer>
    </main>
  );
}
