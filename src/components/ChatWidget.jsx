import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaRobot, FaPaperPlane, FaTimes, FaTrashAlt } from 'react-icons/fa';
import { answer } from '../chatbot/engine';
import { aiEnabled, askLLM } from '../chatbot/ai';
import { renderInline } from '../lib/inline';
import { Bio } from '../data/constants';

const STORE = 'omk-chat-v1';
const STARTERS = ['About Omkar', 'Show skills', 'Work experience', 'Show projects', 'Resume', 'Contact Omkar'];

const welcome = () => ({
  id: 'welcome',
  role: 'bot',
  ...answer('hello'),
});

const load = () => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE) || 'null');
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {
    /* ignore */
  }
  return [welcome()];
};

let seq = 0;
const uid = () => `m${Date.now()}-${seq++}`;

function Actions({ actions, onAsk }) {
  if (!actions?.length) return null;
  return (
    <div className="chat__actions">
      {actions.map((a) =>
        a.to ? (
          <Link key={a.label} to={a.to} className="chat__action">
            {a.label}
          </Link>
        ) : a.href ? (
          <a
            key={a.label}
            className="chat__action"
            href={a.href}
            {...(/^https?:/.test(a.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
          >
            {a.label}
          </a>
        ) : (
          <button key={a.label} type="button" className="chat__action" onClick={() => onAsk(a.ask)}>
            {a.label}
          </button>
        )
      )}
    </div>
  );
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(load);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  // persist for the tab session
  useEffect(() => {
    try {
      sessionStorage.setItem(STORE, JSON.stringify(messages.slice(-40)));
    } catch {
      /* ignore */
    }
  }, [messages]);

  // keep the newest message in view
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing, open]);

  useEffect(() => {
    document.body.classList.toggle('chat-open', open);
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
    return () => document.body.classList.remove('chat-open');
  }, [open]);

  const send = useCallback(async (raw) => {
    const text = (raw ?? '').trim();
    if (!text) return;
    const history = messagesRef.current;
    setMessages((m) => [...m, { id: uid(), role: 'user', text }]);
    setInput('');
    setTyping(true);

    const local = answer(text);
    let reply = local;

    // optional LLM: only used for questions the built-in engine could not match
    if (aiEnabled && !local.matched) {
      const llm = await askLLM(history, text);
      if (llm) reply = { text: llm, actions: local.actions, suggestions: local.suggestions };
    } else {
      await new Promise((r) => setTimeout(r, Math.min(900, 350 + local.text.length * 1.2)));
    }

    setTyping(false);
    setMessages((m) => [...m, { id: uid(), role: 'bot', ...reply }]);
  }, []);

  // open from anywhere (hero button, blog page ...)
  useEffect(() => {
    const onOpen = () => {
      const pending = window.__pendingChat;
      window.__pendingChat = null;
      setOpen(true);
      if (pending?.question) send(pending.question);
    };
    window.addEventListener('open-chat', onOpen);
    if (window.__pendingChat) onOpen(); // event fired before this chunk finished loading
    return () => window.removeEventListener('open-chat', onOpen);
  }, [send]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const clear = () => {
    setMessages([welcome()]);
    try {
      sessionStorage.removeItem(STORE);
    } catch {
      /* ignore */
    }
  };

  const last = messages[messages.length - 1];
  const chips = typing ? [] : last?.role === 'bot' ? last.suggestions ?? (messages.length === 1 ? STARTERS : []) : [];

  return (
    <>
      <button
        type="button"
        className="fab fab--chat"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls="chat-panel"
        aria-label={open ? 'Close chat assistant' : 'Open chat assistant'}
      >
        {open ? <FaTimes size={22} aria-hidden="true" /> : <FaRobot size={26} aria-hidden="true" />}
        {!open && (
          <span className="fab__tip" aria-hidden="true">
            Ask my AI
          </span>
        )}
      </button>

      {open && (
        <section id="chat-panel" className="chat" role="dialog" aria-label={`Chat with ${Bio.name}'s assistant`}>
          <header className="chat__head">
            <span className="chat__avatar" aria-hidden="true">
              <FaRobot />
            </span>
            <div className="chat__who">
              <strong>Ask about Omkar</strong>
              <small>
                <span className="chat__online" aria-hidden="true" /> {aiEnabled ? 'AI assistant' : 'Portfolio assistant'}
              </small>
            </div>
            <button type="button" className="icon-btn" onClick={clear} aria-label="Clear conversation" title="Clear chat">
              <FaTrashAlt size={14} />
            </button>
            <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="Close chat">
              <FaTimes />
            </button>
          </header>

          <div className="chat__list" ref={listRef} role="log" aria-live="polite" aria-relevant="additions">
            {messages.map((m) => (
              <div key={m.id} className={`chat__row chat__row--${m.role}`}>
                <div className="chat__bubble">{m.text.split('\n').map((line, i, arr) => (
                  <span key={i}>
                    {renderInline(line)}
                    {i < arr.length - 1 && <br />}
                  </span>
                ))}</div>
                {m.role === 'bot' && <Actions actions={m.actions} onAsk={send} />}
              </div>
            ))}
            {typing && (
              <div className="chat__row chat__row--bot" aria-label="Assistant is typing">
                <div className="chat__bubble chat__typing">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            )}
          </div>

          {chips.length > 0 && (
            <div className="chat__chips" aria-label="Suggested questions">
              {chips.map((c) => (
                <button key={c} type="button" className="chat__chip" onClick={() => send(c)}>
                  {c}
                </button>
              ))}
            </div>
          )}

          <form
            className="chat__form"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about skills, projects, resume…"
              aria-label="Your question"
              maxLength={300}
              autoComplete="off"
            />
            <button type="submit" className="chat__send" aria-label="Send" disabled={!input.trim() || typing}>
              <FaPaperPlane />
            </button>
          </form>
          <p className="chat__note">Answers come from this portfolio's content{aiEnabled ? ' with AI help' : ''}.</p>
        </section>
      )}
    </>
  );
}
