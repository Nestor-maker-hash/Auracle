"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowUp, ArrowUpRight, AudioLines, BriefcaseBusiness, Check, ChevronDown,
  Compass, FileText, Globe2, Menu, MessageCircle, Plus,
  ShieldCheck, Sparkles, UserRound, X, Trash2,
} from "lucide-react";

type Message = { id: string; role: "assistant" | "user"; text: string; createdAt: number };
type Conversation = { id: string; title: string; messages: Message[]; updatedAt: number };

const STORAGE_KEY = "auracle.conversations.v1";
const suggestions = [
  { icon: BriefcaseBusiness, title: "Find a supplier", detail: "Source products and services" },
  { icon: UserRound, title: "Find someone", detail: "Discover people with the right skills" },
  { icon: Globe2, title: "Explore opportunities", detail: "Work, partnerships and more" },
];
const followUps = ["What details should I provide?", "Help me clarify what I need", "What should happen next?"];

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
function currentTimestamp() { return Date.now(); }
function makeConversation(): Conversation {
  return { id: makeId(), title: "New conversation", messages: [], updatedAt: Date.now() };
}
function titleFrom(text: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 42 ? clean.slice(0, 39) + "…" : clean || "New conversation";
}

export default function Home() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState("");
  const [draft, setDraft] = useState("");
  const [showIntelligence, setShowIntelligence] = useState(false);
  const [showDiscover, setShowDiscover] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const hydration = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Conversation[];
          if (Array.isArray(parsed)) {
            setConversations(parsed);
            if (parsed.length) setActiveId([...parsed].sort((a, b) => b.updatedAt - a.updatedAt)[0].id);
          }
        }
      } catch {
        // A damaged local history should not prevent a new conversation.
      }
      setReady(true);
    }, 0);

    return () => window.clearTimeout(hydration);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
  }, [conversations, ready]);

  const active = conversations.find((item) => item.id === activeId);
  const messages = active?.messages ?? [];
  const recent = useMemo(() => [...conversations].sort((a, b) => b.updatedAt - a.updatedAt), [conversations]);

  function startConversation() {
    const next = makeConversation();
    setConversations((current) => [next, ...current]);
    setActiveId(next.id);
    setDraft("");
    setMobileMenu(false);
  }

  function sendMessage(event?: FormEvent<HTMLFormElement>, value?: string) {
    event?.preventDefault();
    const text = (value ?? draft).trim();
    if (!text) return;
    const now = currentTimestamp();
    const message: Message = { id: makeId(), role: "user", text, createdAt: now };
    if (!active) {
      const next: Conversation = { id: makeId(), title: titleFrom(text), messages: [message], updatedAt: now };
      setConversations((current) => [next, ...current]);
      setActiveId(next.id);
    } else {
      setConversations((current) => current.map((item) => item.id === active.id
        ? { ...item, title: item.messages.length ? item.title : titleFrom(text), messages: [...item.messages, message], updatedAt: now }
        : item));
    }
    setDraft("");
  }

  function deleteConversation(id: string) {
    const remaining = conversations.filter((item) => item.id !== id);
    setConversations(remaining);
    if (activeId === id) setActiveId(remaining[0]?.id ?? "");
  }

  const hasMessages = messages.length > 0;

  return (
    <main className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <div className="brand-row">
          <div className="brand-mark"><Sparkles size={17} strokeWidth={2.2} /></div>
          <span className="brand-name">auracle</span>
          <button className="icon-button mobile-close" aria-label="Close menu" onClick={() => setMobileMenu(false)}><X size={18} /></button>
        </div>
        <button className="new-chat" onClick={startConversation}><Plus size={17} /><span>New conversation</span><span className="shortcut">＋ N</span></button>
        <div className="side-section">
          <p className="side-label">WORKSPACE</p>
          <button className="side-link active" onClick={() => setShowDiscover(false)}><MessageCircle size={17} /><span>Ask AURACLE</span></button>
          <button className="side-link" onClick={() => setShowIntelligence(true)}><Sparkles size={17} /><span>My intelligence</span></button>
          <button className={`side-link ${showDiscover ? "selected" : ""}`} onClick={() => setShowDiscover(!showDiscover)}><Compass size={17} /><span>Discover</span></button>
          {showDiscover && <div className="side-sub">Discoveries will appear here when matching is connected.</div>}
        </div>
        <div className="side-section recent-section">
          <div className="side-label-row"><p className="side-label">RECENT</p><span className="recent-count">{conversations.length || ""}</span></div>
          {recent.length ? recent.map((item) => (
            <div className={`recent-wrap ${item.id === activeId ? "recent-active" : ""}`} key={item.id}>
              <button className="recent-item" onClick={() => { setActiveId(item.id); setMobileMenu(false); }}>
                <MessageCircle size={15} /><span>{item.title}</span>
              </button>
              <button className="recent-delete" aria-label={`Delete ${item.title}`} title="Delete conversation" onClick={() => deleteConversation(item.id)}><Trash2 size={13} /></button>
            </div>
          )) : <p className="empty-recent">Your conversations will show up here.</p>}
        </div>
        <div className="sidebar-bottom">
          <button className="profile-button" onClick={() => setShowIntelligence(true)}>
            <div className="avatar">A</div><div className="profile-copy"><strong>Your space</strong><span>Personal account</span></div><ChevronDown size={15} className="profile-chevron" />
          </button>
        </div>
      </aside>

      {mobileMenu && <button className="scrim" aria-label="Close navigation" onClick={() => setMobileMenu(false)} />}
      <section className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button menu-trigger" aria-label="Open menu" onClick={() => setMobileMenu(true)}><Menu size={19} /></button>
            <span className="breadcrumb">AURACLE <span>/</span> <strong>{active?.title ?? "New conversation"}</strong></span>
          </div>
          <div className="topbar-actions">
            <a className="intelligence-trigger" href="/login">Sign in / Create account</a>
            <span className="local-save"><Check size={13} /> Saved on this device</span>
            <button className="intelligence-trigger" onClick={() => setShowIntelligence(true)}><Sparkles size={15} /><span>My intelligence</span></button>
            <button className="avatar top-avatar" aria-label="Open personal intelligence" onClick={() => setShowIntelligence(true)}>A</button>
          </div>
        </header>

        <div className={`conversation ${hasMessages ? "conversation-active" : ""}`}>
          {!hasMessages ? (
            <div className="welcome">
              <div className="welcome-orb"><Sparkles size={23} /></div>
              <p className="eyebrow">A BETTER WAY TO FIND YOUR WAY</p>
              <h1>Good things start<br /><span>with a conversation.</span></h1>
              <p className="welcome-copy">Tell me what you need. I’ll help you find the right people, possibilities and next steps.</p>
              <div className="suggestion-grid">
                {suggestions.map(({ icon: Icon, title, detail }) => (
                  <button className="suggestion-card" key={title} onClick={() => sendMessage(undefined, title === "Find a supplier" ? "Help me find a reliable supplier." : title === "Find someone" ? "Help me find someone with the right skills." : "Show me opportunities that may fit me.")}>
                    <span className="suggestion-icon"><Icon size={18} /></span><span className="suggestion-text"><strong>{title}</strong><small>{detail}</small></span><ArrowUpRight size={16} className="suggestion-arrow" />
                  </button>
                ))}
              </div>
              <div className="privacy-note"><ShieldCheck size={14} /> Your conversations and personal intelligence are private by default.</div>
            </div>
          ) : (
            <div className="message-list">
              <div className="assistant-intro"><div className="mini-orb"><Sparkles size={15} /></div><span>AURACLE</span><span className="response-tag">Conversation workspace</span></div>
              {messages.map((message) => (
                <div className={`message-row ${message.role}`} key={message.id}>
                  {message.role === "assistant" && <div className="message-avatar"><Sparkles size={14} /></div>}
                  <div className="message-bubble">{message.text}<span className="message-time">{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span></div>
                </div>
              ))}
              <div className="engine-notice"><Sparkles size={15} /><div><strong>Your conversation is saved.</strong><p>The live AURACLE reasoning and matching engine is the next connection. Messages are not being sent to an AI service yet.</p></div></div>
              <div className="followup-area"><span className="followup-label">KEEP GOING</span><div className="followup-chips">{followUps.map((item) => <button key={item} onClick={() => sendMessage(undefined, item)}>{item}<ArrowUpRight size={13} /></button>)}</div></div>
            </div>
          )}
        </div>

        <div className="composer-wrap">
          <form className="composer" onSubmit={sendMessage}>
            <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(); } }} placeholder="Tell AURACLE what you're looking for..." rows={2} aria-label="Message AURACLE" />
            <div className="composer-bottom">
              <div className="composer-tools"><button type="button" className="tool-button" title="Add context" aria-label="Add context"><Plus size={17} /></button><span className="composer-hint">Be as specific or as open-ended as you like.</span></div>
              <div className="composer-submit"><button type="button" className="voice-button" aria-label="Voice input (coming later)"><AudioLines size={17} /></button><button type="submit" className="send-button" disabled={!draft.trim()} aria-label="Send message"><ArrowUp size={18} /></button></div>
            </div>
          </form>
          <p className="disclaimer">AURACLE can make mistakes. You stay in control of every important action.</p>
        </div>
      </section>

      {showIntelligence && (
        <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowIntelligence(false); }}>
          <aside className="intelligence-drawer">
            <div className="drawer-header"><div><p className="eyebrow">YOUR PRIVATE SPACE</p><h2>My intelligence</h2></div><button className="icon-button" onClick={() => setShowIntelligence(false)} aria-label="Close dashboard"><X size={19} /></button></div>
            <div className="drawer-intro"><div className="drawer-orb"><Sparkles size={20} /></div><div><strong>Your evolving picture</strong><p>AURACLE builds an understanding of you over time, with your control.</p></div></div>
            <div className="intelligence-status"><span className="status-dot" /><span>Your intelligence space is just getting started.</span></div>
            <div className="intelligence-section"><div className="section-heading"><h3>About you</h3><span>0 facts</span></div><div className="empty-facts"><UserRound size={19} /><strong>Your story starts in conversation.</strong><p>Share what you do, what you know or what you&apos;re working towards. Useful details can be organised here.</p></div></div>
            <div className="intelligence-section"><div className="section-heading"><h3>Things you can do</h3></div>
              <div className="dashboard-row"><BriefcaseBusiness size={17} /><span>Skills & experience</span><span className="row-count">—</span></div>
              <div className="dashboard-row"><Globe2 size={17} /><span>Businesses & capabilities</span><span className="row-count">—</span></div>
              <div className="dashboard-row"><Compass size={17} /><span>Goals & interests</span><span className="row-count">—</span></div>
              <div className="dashboard-row"><FileText size={17} /><span>Needs & opportunities</span><span className="row-count">—</span></div>
            </div>
            <div className="drawer-footnote"><ShieldCheck size={15} /><span>Private by default. Nothing here is published without your approval.</span></div>
          </aside>
        </div>
      )}
    </main>
  );
}
