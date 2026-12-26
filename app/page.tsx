"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePersistentConversations } from "@/lib/conversations/use-persistent-conversations";
import type { FormEvent } from "react";
import {
  ArrowUp, ArrowUpRight, AudioLines, BriefcaseBusiness, Check, ChevronDown,
  Compass, FileText, Globe2, Menu, MessageCircle, Plus,
  ShieldCheck, Sparkles, UserRound, X, Trash2,
} from "lucide-react";

const suggestions = [
  { icon: BriefcaseBusiness, title: "Find a supplier", detail: "Source products and services" },
  { icon: UserRound, title: "Find someone", detail: "Discover people with the right skills" },
  { icon: Globe2, title: "Explore opportunities", detail: "Work, partnerships and more" },
];
const followUps = ["What details should I provide?", "Help me clarify what I need", "What should happen next?"];

type IntelligenceFact = {
  id: string;
  fact_key: string;
  fact_value: unknown;
  epistemic_status: string;
  purpose: string;
  status: string;
};

type OpportunityDraft = {
  id: string;
  intent_type: string;
  summary: string;
  status: string;
  relationship_type: string | null;
  compensation_status: string;
  location_mode: string;
  weekly_hours: number | null;
  unknowns: string[];
};

function formatFactValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (value === null || value === undefined) return "—";
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  try { return JSON.stringify(value) ?? "Saved detail"; } catch { return "Saved detail"; }
}

function readableLabel(value: string): string {
  return value.replaceAll("_", " ");
}

export default function Home() {
  const [draft, setDraft] = useState("");
  const [showIntelligence, setShowIntelligence] = useState(false);
  const [showDiscover, setShowDiscover] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [intelligenceFacts, setIntelligenceFacts] = useState<IntelligenceFact[]>([]);
  const [opportunityDrafts, setOpportunityDrafts] = useState<OpportunityDraft[]>([]);
  const [intelligenceLoading, setIntelligenceLoading] = useState(false);
  const [intelligenceError, setIntelligenceError] = useState("");
  const {
    conversations, activeId, setActiveId, active, messages, authenticated,
    loading, sending, error: conversationError, startConversation, sendMessage: persistMessage,
    deleteConversation,
  } = usePersistentConversations();
  const recent = useMemo(() => [...conversations].sort((a, b) => b.updatedAt - a.updatedAt), [conversations]);

  const loadIntelligence = useCallback(async () => {
    if (!authenticated) return;
    setIntelligenceLoading(true);
    setIntelligenceError("");
    try {
      const response = await fetch("/api/intelligence", { cache: "no-store" });
      if (!response.ok) throw new Error("Unable to load private intelligence.");
      const data = await response.json() as { facts?: IntelligenceFact[]; opportunities?: OpportunityDraft[] };
      setIntelligenceFacts(Array.isArray(data.facts) ? data.facts : []);
      setOpportunityDrafts(Array.isArray(data.opportunities) ? data.opportunities : []);
    } catch {
      setIntelligenceError("Your private intelligence could not be loaded. Please try again.");
    } finally {
      setIntelligenceLoading(false);
    }
  }, [authenticated]);

  useEffect(() => {
    if (!showIntelligence || !authenticated) return;
    let cancelled = false;
    fetch("/api/intelligence", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load private intelligence.");
        return response.json() as Promise<{ facts?: IntelligenceFact[]; opportunities?: OpportunityDraft[] }>;
      })
      .then((data) => {
        if (cancelled) return;
        setIntelligenceFacts(Array.isArray(data.facts) ? data.facts : []);
        setOpportunityDrafts(Array.isArray(data.opportunities) ? data.opportunities : []);
        setIntelligenceError("");
      })
      .catch(() => {
        if (!cancelled) setIntelligenceError("Your private intelligence could not be loaded. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setIntelligenceLoading(false);
      });
    return () => { cancelled = true; };
  }, [showIntelligence, authenticated]);

  async function submitIntelligenceDecision(payload: Record<string, string>) {
    setIntelligenceError("");
    try {
      const response = await fetch("/api/intelligence", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Unable to save your decision.");
      await loadIntelligence();
    } catch (error) {
      setIntelligenceError(error instanceof Error ? error.message : "Unable to save your decision.");
    }
  }

  function handleStartConversation() {
    startConversation();
    setDraft("");
    setMobileMenu(false);
  }

  async function sendMessage(event?: FormEvent<HTMLFormElement>, value?: string) {
    event?.preventDefault();
    const text = (value ?? draft).trim();
    if (!text) return;
    const saved = await persistMessage(text);
    if (saved) setDraft("");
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
        <button className="new-chat" onClick={handleStartConversation}><Plus size={17} /><span>New conversation</span><span className="shortcut">＋ N</span></button>
        <div className="side-section">
          <p className="side-label">WORKSPACE</p>
          <button className="side-link active" onClick={() => setShowDiscover(false)}><MessageCircle size={17} /><span>Ask AURACLE</span></button>
          <button className="side-link" onClick={() => { setIntelligenceLoading(true); setShowIntelligence(true); }}><Sparkles size={17} /><span>My intelligence</span></button>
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
              <button className="recent-delete" aria-label={`Delete ${item.title}`} title="Delete conversation" onClick={() => void deleteConversation(item.id)}><Trash2 size={13} /></button>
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
            {!authenticated && !loading && !conversationError && <a className="intelligence-trigger" href="/login">Sign in / Create account</a>}
            {authenticated && <span className="local-save"><Check size={13} /> Saved to your account</span>}
            <button className="intelligence-trigger" onClick={() => setShowIntelligence(true)}><Sparkles size={15} /><span>My intelligence</span></button>
            <button className="avatar top-avatar" aria-label="Open personal intelligence" onClick={() => setShowIntelligence(true)}>A</button>
          </div>
        </header>

        <div className={`conversation ${hasMessages ? "conversation-active" : ""}`}>
          {conversationError && <div className="engine-notice" role="alert"><ShieldCheck size={15} /><div><strong>Conversation storage issue</strong><p>{conversationError}</p></div></div>}
          {!authenticated && !loading && !conversationError && <div className="engine-notice"><ShieldCheck size={15} /><div><strong>Sign in to save your conversations.</strong><p>Your messages will be stored securely in your AURACLE account, not just on this device. <a href="/login">Sign in or create an account</a>.</p></div></div>}
          {loading ? <div className="engine-notice"><Sparkles size={15} /><div><strong>Loading your conversations…</strong></div></div> : !hasMessages ? (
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
              <div className="assistant-intro"><div className="mini-orb"><Sparkles size={15} /></div><span>AURACLE</span><span className="response-tag">AI conversation</span></div>
              {messages.map((message) => (
                <div className={`message-row ${message.role}`} key={message.id}>
                  {message.role === "assistant" && <div className="message-avatar"><Sparkles size={14} /></div>}
                  <div className="message-bubble">{message.text}<span className="message-time">{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span></div>
                </div>
              ))}
              {sending && <div className="message-row assistant"><div className="message-avatar"><Sparkles size={14} /></div><div className="message-bubble">AURACLE is thinking…</div></div>}
              <div className="followup-area"><span className="followup-label">KEEP GOING</span><div className="followup-chips">{followUps.map((item) => <button key={item} onClick={() => sendMessage(undefined, item)}>{item}<ArrowUpRight size={13} /></button>)}</div></div>
            </div>
          )}
        </div>

        <div className="composer-wrap">
          <form className="composer" onSubmit={sendMessage}>
            <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(); } }} placeholder="Tell AURACLE what you're looking for..." rows={2} aria-label="Message AURACLE" />
            <div className="composer-bottom">
              <div className="composer-tools"><button type="button" className="tool-button" title="Add context" aria-label="Add context"><Plus size={17} /></button><span className="composer-hint">Be as specific or as open-ended as you like.</span></div>
              <div className="composer-submit"><button type="button" className="voice-button" aria-label="Voice input (coming later)"><AudioLines size={17} /></button><button type="submit" className="send-button" disabled={!draft.trim() || sending} aria-label="Send message"><ArrowUp size={18} /></button></div>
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
            <div className="intelligence-status" aria-live="polite">
              <span className="status-dot" />
              <span>{intelligenceLoading ? "Loading your private intelligence…" : `${intelligenceFacts.length} facts · ${opportunityDrafts.length} opportunity drafts`}</span>
            </div>
            {intelligenceError && <div className="empty-facts" role="alert"><strong>Unable to load intelligence</strong><p>{intelligenceError}</p></div>}
            <div className="intelligence-section">
              <div className="section-heading"><h3>About you</h3><span>{intelligenceFacts.length} facts</span></div>
              {intelligenceFacts.length === 0 ? (
                <div className="empty-facts"><UserRound size={19} /><strong>Your story starts in conversation.</strong><p>When useful details are proposed and saved, they will appear here for your review.</p></div>
              ) : intelligenceFacts.map((fact) => (
                <div className="intelligence-record" key={fact.id}>
                  <div className="dashboard-row">
                    <UserRound size={15} />
                    <span>{readableLabel(fact.fact_key)}: {formatFactValue(fact.fact_value).slice(0, 100)}</span>
                    <span className="row-count">{fact.status === "proposed" ? "Proposed" : readableLabel(fact.status)}</span>
                  </div>
                  {fact.status === "proposed" && (
                    <div className="record-actions">
                      <button className="record-action" onClick={() => void submitIntelligenceDecision({ kind: "fact_decision", factId: fact.id, decision: "confirm" })}>Confirm</button>
                      <button className="record-action muted" onClick={() => void submitIntelligenceDecision({ kind: "fact_decision", factId: fact.id, decision: "reject" })}>Reject</button>
                    </div>
                  )}
                  {fact.status === "confirmed" && <div className="record-actions"><button className="record-action muted" onClick={() => void submitIntelligenceDecision({ kind: "fact_decision", factId: fact.id, decision: "withdraw" })}>Withdraw fact</button></div>}
                </div>
              ))}
            </div>
            <div className="intelligence-section">
              <div className="section-heading"><h3>Opportunity drafts</h3><span>{opportunityDrafts.length}</span></div>
              {opportunityDrafts.length === 0 ? (
                <div className="empty-facts"><FileText size={19} /><strong>No saved opportunity drafts yet.</strong><p>As AURACLE structures a request or offer, its private draft will appear here.</p></div>
              ) : opportunityDrafts.map((opportunity) => (
                <div className="intelligence-record" key={opportunity.id}>
                  <div className="dashboard-row">
                    <FileText size={15} />
                    <span>{opportunity.summary.slice(0, 130)}</span>
                    <span className="row-count">{readableLabel(opportunity.status)}</span>
                  </div>
                  {opportunity.unknowns?.length > 0 && <p className="record-note">Still to clarify: {opportunity.unknowns.map(readableLabel).join(", ")}</p>}
                  {opportunity.status === "draft_ready" && <div className="record-actions"><button className="record-action" onClick={() => void submitIntelligenceDecision({ kind: "opportunity_decision", opportunityId: opportunity.id, decision: "confirm" })}>Confirm draft</button></div>}
                  {["exploring", "clarifying", "draft_ready", "owner_confirmed"].includes(opportunity.status) && <div className="record-actions"><button className="record-action muted" onClick={() => void submitIntelligenceDecision({ kind: "opportunity_decision", opportunityId: opportunity.id, decision: "withdraw" })}>Withdraw draft</button></div>}
                  {opportunity.status === "withdrawn" && <div className="record-actions"><button className="record-action" onClick={() => void submitIntelligenceDecision({ kind: "opportunity_decision", opportunityId: opportunity.id, decision: "reopen" })}>Reopen opportunity</button></div>}
                </div>
              ))}
            </div>
            <div className="intelligence-section"><div className="section-heading"><h3>Things you can do</h3></div>
              <div className="dashboard-row"><BriefcaseBusiness size={17} /><span>Skills & experience</span><span className="row-count">—</span></div>
              <div className="dashboard-row"><Globe2 size={17} /><span>Businesses & capabilities</span><span className="row-count">—</span></div>
              <div className="dashboard-row"><Compass size={17} /><span>Goals & interests</span><span className="row-count">—</span></div>
              <div className="dashboard-row"><FileText size={17} /><span>Needs & opportunities</span><span className="row-count">—</span></div>
            </div>
            <div className="drawer-footnote"><ShieldCheck size={15} /><span>Private by default. Confirming a draft does not publish it or contact anyone.</span></div>
          </aside>
        </div>
      )}
    </main>
  );
}
