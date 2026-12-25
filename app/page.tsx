"use client";

import { FormEvent, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  AudioLines,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  Compass,
  FileText,
  Globe2,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";

type Message = { role: "assistant" | "user"; text: string };

const suggestions = [
  { icon: BriefcaseBusiness, title: "Find a supplier", detail: "Source products and services" },
  { icon: UserRound, title: "Find someone", detail: "Discover people with the right skills" },
  { icon: Globe2, title: "Explore opportunities", detail: "Work, partnerships and more" },
];

const initialMessages: Message[] = [
  {
    role: "assistant",
    text: "Hello! I'm AURACLE. Tell me what you're trying to do, what you need, or who you're hoping to find. I'll help you figure out the next step.",
  },
];

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [showIntelligence, setShowIntelligence] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [sent, setSent] = useState(false);

  function sendMessage(event?: FormEvent<HTMLFormElement>, value?: string) {
    event?.preventDefault();
    const text = (value ?? draft).trim();
    if (!text) return;
    setMessages((current) => [...current, { role: "user", text }]);
    setDraft("");
    setSent(true);
    window.setTimeout(() => setSent(false), 700);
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

        <button className="new-chat" onClick={() => { setMessages([]); setMobileMenu(false); }}>
          <Plus size={17} /> <span>New conversation</span>
          <span className="shortcut">⌘ K</span>
        </button>

        <div className="side-section">
          <p className="side-label">WORKSPACE</p>
          <button className="side-link active"><MessageCircle size={17} /> <span>Ask AURACLE</span></button>
          <button className="side-link" onClick={() => setShowIntelligence(true)}><Sparkles size={17} /> <span>My intelligence</span></button>
          <button className="side-link" onClick={() => setShowHistory(!showHistory)}><Compass size={17} /> <span>Discover</span></button>
          {showHistory && <div className="side-sub">Your discoveries will appear here.</div>}
        </div>

        <div className="side-section recent-section">
          <div className="side-label-row"><p className="side-label">RECENT</p><button className="tiny-icon" aria-label="More"><MoreHorizontal size={16} /></button></div>
          {hasMessages ? (
            <button className="recent-item"><MessageCircle size={15} /><span>{messages.find((m) => m.role === "user")?.text ?? "New conversation"}</span></button>
          ) : (
            <p className="empty-recent">Your conversations will show up here.</p>
          )}
        </div>

        <div className="sidebar-bottom">
          <button className="profile-button" onClick={() => setShowIntelligence(true)}>
            <div className="avatar">N</div>
            <div className="profile-copy"><strong>Your space</strong><span>Personal account</span></div>
            <ChevronDown size={15} className="profile-chevron" />
          </button>
        </div>
      </aside>

      {mobileMenu && <button className="scrim" aria-label="Close navigation" onClick={() => setMobileMenu(false)} />}

      <section className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button menu-trigger" aria-label="Open menu" onClick={() => setMobileMenu(true)}><Menu size={19} /></button>
            <span className="breadcrumb">AURACLE <span>/</span> <strong>New conversation</strong></span>
          </div>
          <div className="topbar-actions">
            <button className="intelligence-trigger" onClick={() => setShowIntelligence(true)}><Sparkles size={15} /> <span>My intelligence</span></button>
            <button className="avatar top-avatar" aria-label="Open personal intelligence" onClick={() => setShowIntelligence(true)}>N</button>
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
                    <span className="suggestion-icon"><Icon size={18} /></span>
                    <span className="suggestion-text"><strong>{title}</strong><small>{detail}</small></span>
                    <ArrowUpRight size={16} className="suggestion-arrow" />
                  </button>
                ))}
              </div>
              <div className="privacy-note"><ShieldCheck size={14} /> Your conversations and personal intelligence are private by default.</div>
            </div>
          ) : (
            <div className="message-list">
              <div className="assistant-intro"><div className="mini-orb"><Sparkles size={15} /></div><span>AURACLE</span><span className="response-tag">Here to help</span></div>
              {initialMessages.concat(messages).map((message, index) => (
                <div className={`message-row ${message.role}`} key={index}>
                  {message.role === "assistant" && <div className="message-avatar"><Sparkles size={14} /></div>}
                  <div className="message-bubble">{message.text}</div>
                </div>
              ))}
              {sent && <div className="thinking-line"><span /><span /><span /> AURACLE is thinking</div>}
              {!sent && <div className="demo-response"><Sparkles size={15} /><span>I’m ready to help shape this into a clear request. Live AI matching will connect here as we build the next layer.</span></div>}
            </div>
          )}
        </div>

        <div className="composer-wrap">
          <form className="composer" onSubmit={sendMessage}>
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(); } }}
              placeholder="Tell AURACLE what you're looking for..."
              rows={2}
              aria-label="Message AURACLE"
            />
            <div className="composer-bottom">
              <div className="composer-tools">
                <button type="button" className="tool-button" title="Add context"><Plus size={17} /></button>
                <span className="composer-hint">Be as specific or as open-ended as you like.</span>
              </div>
              <div className="composer-submit">
                <button type="button" className="voice-button" aria-label="Voice input"><AudioLines size={17} /></button>
                <button type="submit" className="send-button" disabled={!draft.trim()} aria-label="Send message"><ArrowUp size={18} /></button>
              </div>
            </div>
          </form>
          <p className="disclaimer">AURACLE can make mistakes. You stay in control of every important action.</p>
        </div>
      </section>

      {showIntelligence && (
        <div className="drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowIntelligence(false); }}>
          <aside className="intelligence-drawer">
            <div className="drawer-header">
              <div><p className="eyebrow">YOUR PRIVATE SPACE</p><h2>My intelligence</h2></div>
              <button className="icon-button" onClick={() => setShowIntelligence(false)} aria-label="Close dashboard"><X size={19} /></button>
            </div>
            <div className="drawer-intro"><div className="drawer-orb"><Sparkles size={20} /></div><div><strong>Your evolving picture</strong><p>AURACLE builds an understanding of you over time, with your control.</p></div></div>
            <div className="intelligence-status"><span className="status-dot" /> <span>Your intelligence space is just getting started.</span></div>
            <div className="intelligence-section"><div className="section-heading"><h3>About you</h3><span>0 facts</span></div><div className="empty-facts"><UserRound size={19} /><strong>Your story starts in conversation.</strong><p>Share what you do, what you know or what you're working towards. Useful details can be organised here.</p></div></div>
            <div className="intelligence-section"><div className="section-heading"><h3>Things you can do</h3></div><div className="dashboard-row"><BriefcaseBusiness size={17} /><span>Skills & experience</span><span className="row-count">—</span></div><div className="dashboard-row"><Globe2 size={17} /><span>Businesses & capabilities</span><span className="row-count">—</span></div><div className="dashboard-row"><Compass size={17} /><span>Goals & interests</span><span className="row-count">—</span></div><div className="dashboard-row"><FileText size={17} /><span>Needs & opportunities</span><span className="row-count">—</span></div></div>
            <div className="drawer-footnote"><ShieldCheck size={15} /><span>Private by default. Nothing here is published without your approval.</span></div>
          </aside>
        </div>
      )}
    </main>
  );
}