"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient as createSupabaseBrowserClient } from "@/lib/supabase/client";
import { usePersistentConversations } from "@/lib/conversations/use-persistent-conversations";
import type { FormEvent } from "react";
import {
  ArrowUp, ArrowUpRight, AudioLines, BriefcaseBusiness, Check, ChevronDown,
  Compass, FileText, Globe2, Inbox, Menu, MessageCircle, Plus,
  ShieldCheck, Sparkles, UserRound, X, Trash2, LogOut,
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
  discoverable: boolean;
};

type PublicMemberSummary = {
  slug: string;
  display_name: string;
  headline: string;
  bio: string;
  location_label: string;
  experience_summary: string;
  experience_level: string;
  availability: string;
  skills: string[];
  interests: string[];
  languages: string[];
  services: string[];
  products: string[];
  work_preferences: string[];
  portfolio_url: string;
  website_url: string;
};

type MessageRequest = {
  id: string;
  message: string;
  status: string;
  direction: "incoming" | "outgoing";
  created_at: string;
  threadId: string | null;
  otherPerson: PublicMemberSummary | null;
  opportunity: { summary: string; intent_type: string } | null;
};

type InboxThread = {
  id: string;
  created_at: string;
  last_message_at: string;
  otherPerson: PublicMemberSummary | null;
  opportunity: { summary: string; intent_type: string } | null;
  last_message: string;
  last_message_is_mine: boolean;
};

type InboxChatMessage = {
  id: string;
  content: string;
  created_at: string;
  is_mine: boolean;
};

type OpportunityDisclosure = Record<string, unknown>;

function disclosureEntries(payload: OpportunityDisclosure) {
  return Object.entries(payload).filter(([, value]) =>
    value !== null && value !== undefined && value !== "" &&
    !(Array.isArray(value) && value.length === 0) &&
    !(typeof value === "object" && !Array.isArray(value) && value !== null && Object.keys(value).length === 0)
  );
}

type DiscoveryResult = {
  id: string;
  label: string;
  score: number;
  fairnessAdjustment: number;
  adjustedScore: number;
  reasons: string[];
  unknowns: string[];
  contactStatus?: "not_contacted" | "pending" | "accepted" | "declined" | string;
};

type ExternalDiscoveryResult = {
  id: string;
  displayName: string;
  profileUrl: string;
  source: string;
  sourceUrl: string;
  lastCheckedAt: string;
  freshness: string;
  identityConfidence: string;
  score: number;
  reasons: string[];
  unknowns: string[];
  evidence: { claim: string; kind: string; epistemicStatus: string; sourceUrl: string; observedAt: string }[];
  contacts: { channel: string; value: string; sourceUrl: string }[];
  connectionAvailable: boolean;
};

type ExternalDiscoveryMeta = {
  searchedSources: string[];
  skippedSources: { source: string; reason: string }[];
  warnings: string[];
  note: string;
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

type ProfileFieldEvidence = { field: string; sourceMessageId: string; excerpt: string; basis: string };
type PrivateProfileDraft = { profile: Partial<PublicProfileDraft>; evidence: ProfileFieldEvidence[]; generated_at: string };
type PublicProfileDraft = {
  slug: string; display_name: string; headline: string; bio: string; location_label: string;
  experience_summary: string; experience_level: string; availability: string; skills: string[]; interests: string[]; languages: string[];
  services: string[]; products: string[]; work_preferences: string[];
  portfolio_url: string; website_url: string; is_published: boolean; allow_matching: boolean; profile_field_evidence?: ProfileFieldEvidence[]; private_draft?: PrivateProfileDraft | null;
};
const emptyPublicProfile: PublicProfileDraft = {
  slug: "", display_name: "", headline: "", bio: "", location_label: "", experience_summary: "",
  experience_level: "", availability: "", skills: [], interests: [], languages: [], services: [], products: [], work_preferences: [],
  portfolio_url: "", website_url: "", is_published: false, allow_matching: false, profile_field_evidence: [],
};
function parseProfileList(value: string) {
  return value.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 40);
}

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
  const router = useRouter();
  const [draft, setDraft] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const [showIntelligence, setShowIntelligence] = useState(false);
  const [showDiscover, setShowDiscover] = useState(false);
  const [showInbox, setShowInbox] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [intelligenceFacts, setIntelligenceFacts] = useState<IntelligenceFact[]>([]);
  const [opportunityDrafts, setOpportunityDrafts] = useState<OpportunityDraft[]>([]);
  const [publicProfile, setPublicProfile] = useState<PublicProfileDraft>(emptyPublicProfile);
  const [publishedProfileSnapshot, setPublishedProfileSnapshot] = useState<PublicProfileDraft>(emptyPublicProfile);
  const [profileLoading, setProfileLoading] = useState(false);
  const [intelligenceLoaded, setIntelligenceLoaded] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSaved, setProfileSaved] = useState(false);
  const [editingPrivateDraft, setEditingPrivateDraft] = useState(false);
  const [intelligenceLoading, setIntelligenceLoading] = useState(false);
  const [intelligenceError, setIntelligenceError] = useState("");
  const [discoveryResults, setDiscoveryResults] = useState<DiscoveryResult[]>([]);
  const [externalDiscoveryResults, setExternalDiscoveryResults] = useState<ExternalDiscoveryResult[]>([]);
  const [externalDiscoveryMeta, setExternalDiscoveryMeta] = useState<ExternalDiscoveryMeta | null>(null);
  const [discoveryOpportunityId, setDiscoveryOpportunityId] = useState("");
  const [discoveryQuery, setDiscoveryQuery] = useState("");
  const [freeDiscoveryResults, setFreeDiscoveryResults] = useState<Array<{
    displayName: string; headline: string | null; bio: string | null; location: string | null;
    skills: string[] | null; services: string[] | null; products: string[] | null;
    experience: string | null; publicProfileUrl: string; score: number;
    matchedCriteria: string[]; unknowns: string[]; conflicts: string[];
  }>>([]);

  const [discoveryLoading, setDiscoveryLoading] = useState(false);
  const [discoveryError, setDiscoveryError] = useState("");
  const [activeMessageMatch, setActiveMessageMatch] = useState("");
  const [messageRequestDraft, setMessageRequestDraft] = useState("");
  const [sendingRequest, setSendingRequest] = useState(false);
  const [sentRequestIds, setSentRequestIds] = useState<string[]>([]);
  const [chatActionMatch, setChatActionMatch] = useState("");
  const [chatActionDraft, setChatActionDraft] = useState("");
  const [chatActionSending, setChatActionSending] = useState(false);
  const [chatActionError, setChatActionError] = useState("");
  const [chatActionSentIds, setChatActionSentIds] = useState<string[]>([]);
  const [messageRequests, setMessageRequests] = useState<MessageRequest[]>([]);
  const [inboxThreads, setInboxThreads] = useState<InboxThread[]>([]);
  const [activeInboxThreadId, setActiveInboxThreadId] = useState("");
  const [threadMessages, setThreadMessages] = useState<InboxChatMessage[]>([]);
  const [chatDraft, setChatDraft] = useState("");
  const [requestsLoading, setRequestsLoading] = useState(false);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [inboxError, setInboxError] = useState("");
  const [disclosurePreview, setDisclosurePreview] = useState<OpportunityDisclosure | null>(null);
  const [disclosedOpportunity, setDisclosedOpportunity] = useState<OpportunityDisclosure | null>(null);
  const [canApproveDisclosure, setCanApproveDisclosure] = useState(false);
  const [disclosureApprovedAt, setDisclosureApprovedAt] = useState("");
  const [disclosureApproving, setDisclosureApproving] = useState(false);
  const {
    conversations, activeId, setActiveId, active, messages, authenticated,
    loading, sending, error: conversationError, startConversation, sendMessage: persistMessage,
    deleteConversation,
  } = usePersistentConversations();
  const recent = useMemo(() => [...conversations].sort((a, b) => b.updatedAt - a.updatedAt), [conversations]);

  const conversationScrollRef = useRef<HTMLDivElement | null>(null);

  // Keep the newest message and the thinking indicator visible above the fixed composer.
  useEffect(() => {
    const container = conversationScrollRef.current;
    if (!container || showInbox || showDiscover) return;
    const frame = window.requestAnimationFrame(() => {
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [messages, sending, activeId, showInbox, showDiscover]);


  // Keep chat composers anchored to the visible viewport, not the layout viewport.
  // Android browsers often leave the layout viewport unchanged when the keyboard opens.
  useEffect(() => {
    const root = document.documentElement;
    const viewport = window.visualViewport;
    const updateViewport = () => {
      const visibleHeight = viewport?.height ?? window.innerHeight;
      const visibleTop = viewport?.offsetTop ?? 0;
      const keyboardInset = Math.max(0, window.innerHeight - visibleHeight - visibleTop);
      root.style.setProperty("--auracle-visual-viewport-height", `${visibleHeight}px`);
      root.style.setProperty("--auracle-visual-viewport-bottom", `${keyboardInset}px`);
    };

    updateViewport();
    viewport?.addEventListener("resize", updateViewport);
    viewport?.addEventListener("scroll", updateViewport);
    window.addEventListener("resize", updateViewport);
    window.addEventListener("orientationchange", updateViewport);

    return () => {
      viewport?.removeEventListener("resize", updateViewport);
      viewport?.removeEventListener("scroll", updateViewport);
      window.removeEventListener("resize", updateViewport);
      window.removeEventListener("orientationchange", updateViewport);
      root.style.removeProperty("--auracle-visual-viewport-height");
      root.style.removeProperty("--auracle-visual-viewport-bottom");
    };
  }, []);


  const loadIntelligence = useCallback(async () => {
    if (!authenticated) return;
    if (!intelligenceLoaded) setIntelligenceLoading(true);
    setIntelligenceError("");
    try {
      const response = await fetch("/api/intelligence", { cache: "no-store" });
      if (!response.ok) throw new Error("Unable to load private intelligence.");
      const data = await response.json() as {
        facts?: IntelligenceFact[];
        opportunities?: OpportunityDraft[];
        profile?: PublicProfileDraft | null;
      };
      setIntelligenceFacts(Array.isArray(data.facts) ? data.facts : []);
      setOpportunityDrafts(Array.isArray(data.opportunities) ? data.opportunities : []);
      const savedProfile = { ...emptyPublicProfile, ...(data.profile ?? {}) };
      setPublishedProfileSnapshot(savedProfile);
      if (savedProfile.private_draft?.profile) {
        setPublicProfile({ ...savedProfile, ...savedProfile.private_draft.profile, slug: savedProfile.slug, is_published: savedProfile.is_published, allow_matching: savedProfile.allow_matching, private_draft: savedProfile.private_draft });
        setEditingPrivateDraft(true);
      } else {
        setPublicProfile(savedProfile);
        setEditingPrivateDraft(false);
      }
      setProfileError("");
      setIntelligenceLoaded(true);
    } catch {
      setIntelligenceError("Your private intelligence could not be loaded. Please try again.");
    } finally {
      setIntelligenceLoading(false);
      setProfileLoading(false);
    }
  }, [authenticated, intelligenceLoaded]);

  function openIntelligence() {
    setShowDiscover(false);
    setShowInbox(false);
    setShowIntelligence(true);
    void loadIntelligence();
  }

  async function savePublicProfile(publish: boolean, unpublish = false) {
    if (profileSaving) return;
    setProfileSaving(true);
    setProfileError("");
    setProfileSaved(false);
    try {
      if (editingPrivateDraft && !publish && !unpublish) {
        const response = await fetch("/api/profile/draft", {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profile: publicProfile }),
        });
        const data = await response.json() as { error?: string; private_draft?: PrivateProfileDraft };
        if (!response.ok || !data.private_draft) throw new Error(data.error || "Unable to save your private profile draft.");
        setPublicProfile((current) => ({ ...current, private_draft: data.private_draft }));
        setProfileSaved(true);
        return;
      }
      const response = await fetch("/api/profile", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...publicProfile, publish_private_draft: editingPrivateDraft && publish, is_published: unpublish ? false : publish ? true : publicProfile.is_published, allow_matching: unpublish ? false : publicProfile.allow_matching }),
      });
      const data = await response.json() as { error?: string; profile?: PublicProfileDraft };
      if (!response.ok || !data.profile) throw new Error(data.error || "Unable to save your profile.");
      setPublicProfile({ ...emptyPublicProfile, ...data.profile });
      setPublishedProfileSnapshot({ ...emptyPublicProfile, ...data.profile });
      setEditingPrivateDraft(false);
      setProfileSaved(true);
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : "Unable to save your profile.");
    } finally {
      setProfileSaving(false);
    }
  }

  useEffect(() => {
    if (!showDiscover || !authenticated) return;
    let cancelled = false;
    fetch("/api/intelligence", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load your opportunities.");
        return response.json() as Promise<{ facts?: IntelligenceFact[]; opportunities?: OpportunityDraft[] }>;
      })
      .then((data) => {
        if (cancelled) return;
        const opportunities = Array.isArray(data.opportunities) ? data.opportunities : [];
        setOpportunityDrafts(opportunities);
        setIntelligenceFacts(Array.isArray(data.facts) ? data.facts : []);
        setDiscoveryOpportunityId((current) => current || opportunities.find((item) => ["draft_ready", "owner_confirmed"].includes(item.status))?.id || "");
      })
      .catch((error) => {
        if (!cancelled) setDiscoveryError(error instanceof Error ? error.message : "Unable to load opportunities.");
      });
    return () => { cancelled = true; };
  }, [showDiscover, authenticated]);

  async function submitIntelligenceDecision(payload: Record<string, string | boolean>) {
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

  async function searchMatches() {
    const query = discoveryQuery.trim();
    if (!query || discoveryLoading) return;
    setDiscoveryLoading(true);
    setDiscoveryError("");
    setDiscoveryResults([]);
    setExternalDiscoveryResults([]);
    setFreeDiscoveryResults([]);
    setExternalDiscoveryMeta(null);
    setActiveMessageMatch("");
    try {
      const response = await fetch("/api/member-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await response.json() as {
        error?: string;
        results?: Array<{
          displayName: string; headline: string | null; bio: string | null; location: string | null;
          skills: string[] | null; services: string[] | null; products: string[] | null;
          experience: string | null; publicProfileUrl: string; score: number;
          matchedCriteria: string[]; unknowns: string[]; conflicts: string[];
        }>;
        externalMatches?: Array<{
          id: string; displayName: string; profileUrl: string; source: string; sourceUrl: string;
          lastCheckedAt: string | null; freshness: string; identityConfidence: string;
          capabilities?: string[]; evidence?: ExternalDiscoveryResult["evidence"];
          contacts?: ExternalDiscoveryResult["contacts"]; connectionAvailable: boolean;
        }>;
        externalDiscovery?: ExternalDiscoveryMeta;
      };
      if (!response.ok) throw new Error(data.error || "Unable to search for matches.");
      const memberMatches = Array.isArray(data.results) ? data.results : [];
      const publicMatches = Array.isArray(data.externalMatches) ? data.externalMatches : [];
      setFreeDiscoveryResults(memberMatches);
      setExternalDiscoveryResults(publicMatches.map((match) => ({
        id: match.id, displayName: match.displayName, profileUrl: match.profileUrl,
        source: match.source, sourceUrl: match.sourceUrl, lastCheckedAt: match.lastCheckedAt ?? "",
        freshness: match.freshness, identityConfidence: match.identityConfidence, score: 0,
        reasons: match.capabilities ?? [], unknowns: [], evidence: match.evidence ?? [],
        contacts: match.contacts ?? [], connectionAvailable: match.connectionAvailable,
      })));
      setExternalDiscoveryMeta(data.externalDiscovery ?? null);
      if (!memberMatches.length && !publicMatches.length) {
        setDiscoveryError(data.externalDiscovery?.warnings?.length
          ? data.externalDiscovery.warnings.join(" ")
          : "No eligible matches were found in the sources searched. This is not proof that no suitable people exist.");
      }
    } catch (error) {
      setDiscoveryError(error instanceof Error ? error.message : "Unable to search for matches.");
    } finally {
      setDiscoveryLoading(false);
    }
  }

  async function loadInbox() {
    setRequestsLoading(true);
    setInboxError("");
    try {
      const response = await fetch("/api/message-requests", { cache: "no-store" });
      const data = await response.json() as { error?: string; requests?: MessageRequest[]; threads?: InboxThread[] };
      if (!response.ok) throw new Error(data.error || "Unable to load your inbox.");
      setMessageRequests(Array.isArray(data.requests) ? data.requests : []);
      setInboxThreads(Array.isArray(data.threads) ? data.threads : []);
    } catch (error) {
      setInboxError(error instanceof Error ? error.message : "Unable to load your inbox.");
    } finally {
      setRequestsLoading(false);
    }
  }

  async function loadThreadMessages(threadId: string) {
    setChatLoading(true);
    setInboxError("");
    try {
      const response = await fetch(`/api/inbox/threads/${encodeURIComponent(threadId)}/messages`, { cache: "no-store" });
      const data = await response.json() as { error?: string; messages?: InboxChatMessage[] };
      if (!response.ok) throw new Error(data.error || "Unable to load this chat.");
      setThreadMessages(Array.isArray(data.messages) ? data.messages : []);
    } catch (error) {
      setInboxError(error instanceof Error ? error.message : "Unable to load this chat.");
    } finally {
      setChatLoading(false);
    }
  }

  async function loadThreadDisclosure(threadId: string) {
    setDisclosurePreview(null);
    setDisclosedOpportunity(null);
    setCanApproveDisclosure(false);
    setDisclosureApprovedAt("");
    try {
      const response = await fetch(`/api/inbox/threads/${encodeURIComponent(threadId)}/disclosure`, { cache: "no-store" });
      const data = await response.json() as { error?: string; preview?: OpportunityDisclosure; disclosed?: OpportunityDisclosure | null; canApprove?: boolean; approvedAt?: string };
      if (!response.ok) throw new Error(data.error || "Unable to load disclosure details.");
      setDisclosurePreview(data.preview ?? null);
      setDisclosedOpportunity(data.disclosed ?? null);
      setCanApproveDisclosure(data.canApprove === true);
      setDisclosureApprovedAt(data.approvedAt ?? "");
    } catch (error) {
      setInboxError(error instanceof Error ? error.message : "Unable to load disclosure details.");
    }
  }

  async function openInboxThread(threadId: string) {
    setActiveInboxThreadId(threadId);
    setThreadMessages([]);
    await Promise.all([loadThreadMessages(threadId), loadThreadDisclosure(threadId)]);
  }

  async function approveOpportunityDisclosure() {
    if (!activeInboxThreadId || !canApproveDisclosure || disclosureApproving) return;
    setDisclosureApproving(true);
    setInboxError("");
    try {
      const response = await fetch(`/api/inbox/threads/${encodeURIComponent(activeInboxThreadId)}/disclosure`, { method: "POST" });
      const data = await response.json() as { error?: string; disclosed?: OpportunityDisclosure; approvedAt?: string };
      if (!response.ok || !data.disclosed) throw new Error(data.error || "Unable to approve disclosure.");
      setDisclosedOpportunity(data.disclosed);
      setDisclosurePreview(null);
      setCanApproveDisclosure(false);
      setDisclosureApprovedAt(data.approvedAt ?? "");
      await loadInbox();
    } catch (error) {
      setInboxError(error instanceof Error ? error.message : "Unable to approve disclosure.");
    } finally {
      setDisclosureApproving(false);
    }
  }

  async function respondToMessageRequest(requestId: string, decision: "accept" | "decline") {
    setInboxError("");
    try {
      const response = await fetch("/api/message-requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, decision }),
      });
      const data = await response.json() as { error?: string; threadId?: string };
      if (!response.ok) throw new Error(data.error || "Unable to respond to this request.");
      await loadInbox();
      if (decision === "accept" && data.threadId) await openInboxThread(data.threadId);
    } catch (error) {
      setInboxError(error instanceof Error ? error.message : "Unable to respond to this request.");
    }
  }

  async function sendInboxMessage(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const content = chatDraft.trim();
    if (!content || !activeInboxThreadId || chatSending) return;
    setChatSending(true);
    setInboxError("");
    try {
      const response = await fetch(`/api/inbox/threads/${encodeURIComponent(activeInboxThreadId)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await response.json() as { error?: string; message?: InboxChatMessage };
      if (!response.ok || !data.message) throw new Error(data.error || "Unable to send your message.");
      setThreadMessages((current) => [...current, data.message!]);
      setChatDraft("");
      await loadInbox();
    } catch (error) {
      setInboxError(error instanceof Error ? error.message : "Unable to send your message.");
    } finally {
      setChatSending(false);
    }
  }

  useEffect(() => {
    if (!showInbox) return;
    const interval = window.setInterval(() => {
      void fetch("/api/message-requests", { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) return;
          const data = await response.json() as { requests?: MessageRequest[]; threads?: InboxThread[] };
          setMessageRequests(Array.isArray(data.requests) ? data.requests : []);
          setInboxThreads(Array.isArray(data.threads) ? data.threads : []);
        })
        .catch(() => undefined);
    }, 15000);
    return () => window.clearInterval(interval);
  }, [showInbox]);

  useEffect(() => {
    if (!showInbox || !activeInboxThreadId) return;
    const interval = window.setInterval(() => {
      void fetch(`/api/inbox/threads/${encodeURIComponent(activeInboxThreadId)}/messages`, { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) return;
          const data = await response.json() as { messages?: InboxChatMessage[] };
          setThreadMessages(Array.isArray(data.messages) ? data.messages : []);
        })
        .catch(() => undefined);
      void fetch(`/api/inbox/threads/${encodeURIComponent(activeInboxThreadId)}/disclosure`, { cache: "no-store" })
        .then(async (response) => {
          if (!response.ok) return;
          const data = await response.json() as { preview?: OpportunityDisclosure; disclosed?: OpportunityDisclosure | null; canApprove?: boolean; approvedAt?: string };
          setDisclosurePreview(data.preview ?? null);
          setDisclosedOpportunity(data.disclosed ?? null);
          setCanApproveDisclosure(data.canApprove === true);
          setDisclosureApprovedAt(data.approvedAt ?? "");
        })
        .catch(() => undefined);
    }, 5000);
    return () => window.clearInterval(interval);
  }, [showInbox, activeInboxThreadId]);

  async function sendMessageRequest(matchId: string) {
    setSendingRequest(true);
    setDiscoveryError("");
    try {
      const response = await fetch("/api/message-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchResultId: matchId, message: messageRequestDraft.trim() }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Unable to send message request.");
      setSentRequestIds((current) => [...current, matchId]);
      setActiveMessageMatch("");
      setMessageRequestDraft("");
    } catch (error) {
      setDiscoveryError(error instanceof Error ? error.message : "Unable to send message request.");
    } finally {
      setSendingRequest(false);
    }
  }

  async function sendChatMatchRequest(matchId: string) {
    const message = chatActionDraft.trim();
    if (!message || chatActionSending) return;
    setChatActionSending(true);
    setChatActionError("");
    try {
      const response = await fetch("/api/message-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matchResultId: matchId, message }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Unable to send message request.");
      setChatActionSentIds((current) => [...current, matchId]);
      setChatActionMatch("");
      setChatActionDraft("");
    } catch (error) {
      setChatActionError(error instanceof Error ? error.message : "Unable to send message request.");
    } finally {
      setChatActionSending(false);
    }
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError("");
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      router.replace("/login?message=You%20have%20been%20signed%20out.");
      router.refresh();
    } catch {
      setSignOutError("Unable to sign out. Please try again.");
      setSigningOut(false);
    }
  }

  function handleStartConversation() {
    startConversation();
    setDraft("");
    setShowDiscover(false);
    setShowInbox(false);
    setMobileMenu(false);
  }

  async function sendMessage(event?: FormEvent<HTMLFormElement>, value?: string) {
    event?.preventDefault();
    const text = (value ?? draft).trim();
    if (!text) return;
    // Clear the controlled composer immediately; the optimistic message is rendered in chat.
    setDraft("");
    await persistMessage(text);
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
          <button className={`side-link ${!showDiscover && !showInbox ? "active" : ""}`} onClick={() => { setShowDiscover(false); setShowInbox(false); }}><MessageCircle size={17} /><span>Ask AURACLE</span></button>
          <button className="side-link" onClick={openIntelligence}><Sparkles size={17} /><span>My intelligence</span></button>
          <button className={`side-link ${showDiscover ? "active" : ""}`} onClick={() => { setShowDiscover(true); setShowInbox(false); setShowIntelligence(false); }}><Compass size={17} /><span>Discover</span></button>
          <button className={`side-link ${showInbox ? "active" : ""}`} onClick={() => { setShowInbox(true); setShowDiscover(false); setShowIntelligence(false); setActiveInboxThreadId(""); void loadInbox(); }}><Inbox size={17} /><span>Inbox</span></button>
        </div>
        <div className="side-section recent-section">
          <div className="side-label-row"><p className="side-label">RECENT</p><span className="recent-count">{conversations.length || ""}</span></div>
          {recent.length ? recent.map((item) => (
            <div className={`recent-wrap ${item.id === activeId ? "recent-active" : ""}`} key={item.id}>
              <button className="recent-item" onClick={() => { setActiveId(item.id); setShowDiscover(false); setShowInbox(false); setMobileMenu(false); }}>
                <MessageCircle size={15} /><span>{item.title}</span>
              </button>
              <button className="recent-delete" aria-label={`Delete ${item.title}`} title="Delete conversation" onClick={() => void deleteConversation(item.id)}><Trash2 size={13} /></button>
            </div>
          )) : <p className="empty-recent">Your conversations will show up here.</p>}
        </div>
        <div className="sidebar-bottom">
          <button className="profile-button" onClick={openIntelligence}>
            <div className="avatar">A</div><div className="profile-copy"><strong>Your space</strong><span>Personal account</span></div><ChevronDown size={15} className="profile-chevron" />
          </button>
        </div>
      </aside>

      {mobileMenu && <button className="scrim" aria-label="Close navigation" onClick={() => setMobileMenu(false)} />}
      <section className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button menu-trigger" aria-label="Open menu" onClick={() => setMobileMenu(true)}><Menu size={19} /></button>
            <span className="breadcrumb">AURACLE <span>/</span> <strong>{showInbox ? "Inbox" : showDiscover ? "Discover" : active?.title ?? "New conversation"}</strong></span>
          </div>
          <div className="topbar-actions">
            {!authenticated && !loading && !conversationError && <a className="intelligence-trigger" href="/login">Sign in / Create account</a>}
            {authenticated && <span className="local-save"><Check size={13} /> Saved to your account</span>}
            {authenticated && <button className="intelligence-trigger" onClick={() => void handleSignOut()} disabled={signingOut} aria-label="Sign out"><LogOut size={15} /><span>{signingOut ? "Signing out…" : "Sign out"}</span></button>}
            {signOutError && <span className="discovery-note" role="alert">{signOutError}</span> }
            <button className="intelligence-trigger" onClick={() => setShowIntelligence(true)}><Sparkles size={15} /><span>My intelligence</span></button>
            <button className="avatar top-avatar" aria-label="Open personal intelligence" onClick={() => setShowIntelligence(true)}>A</button>
          </div>
        </header>

        <div ref={conversationScrollRef} className={`conversation ${hasMessages ? "conversation-active" : ""}`}>
          {showInbox ? (
            <div className="inbox-panel">
              <div className="inbox-heading">
                <div><p className="eyebrow">PERSON-TO-PERSON</p><h1>Your inbox.</h1><p>Requests and private chats with people you&apos;ve agreed to connect with.</p></div>
                <button className="inbox-refresh" onClick={() => void loadInbox()} disabled={requestsLoading}><Inbox size={15} /> {requestsLoading ? "Refreshing…" : "Refresh"}</button>
              </div>
              {!authenticated ? <div className="engine-notice"><ShieldCheck size={15} /><div><strong>Sign in to use your inbox.</strong><p>Your requests and private chats belong to your AURACLE account.</p></div></div> : (
                <>
                  {inboxError && <div className="discovery-notice" role="alert">{inboxError}</div>}
                  {activeInboxThreadId ? (
                    <section className="inbox-chat">
                      <div className="inbox-chat-header">
                        <button className="record-action muted" onClick={() => { setActiveInboxThreadId(""); setThreadMessages([]); setDisclosurePreview(null); setDisclosedOpportunity(null); setCanApproveDisclosure(false); }}>← Back to inbox</button>
                        <div className="inbox-person-heading">
                          <strong>{inboxThreads.find((thread) => thread.id === activeInboxThreadId)?.otherPerson?.display_name || "AURACLE member"}</strong>
                          <p>{inboxThreads.find((thread) => thread.id === activeInboxThreadId)?.otherPerson?.headline || "Private person-to-person conversation"}</p>
                          {inboxThreads.find((thread) => thread.id === activeInboxThreadId)?.otherPerson?.slug && (
                            <Link className="inbox-profile-link" href={`/p/${encodeURIComponent(inboxThreads.find((thread) => thread.id === activeInboxThreadId)!.otherPerson!.slug)}`}>View public profile <ArrowUpRight size={12} /></Link>
                          )}
                        </div>
                      </div>
                      {disclosedOpportunity ? (
                        <div className="disclosure-card">
                          <div className="disclosure-card-heading"><strong>Owner-approved opportunity details</strong><span>Shared for this chat only</span></div>
                          {disclosureApprovedAt && <p className="disclosure-timestamp">Approved {new Date(disclosureApprovedAt).toLocaleString()}</p>}
                          <dl>{disclosureEntries(disclosedOpportunity).map(([key, value]) => <div key={key}><dt>{readableLabel(key)}</dt><dd>{formatFactValue(value)}</dd></div>)}</dl>
                        </div>
                      ) : canApproveDisclosure && disclosurePreview ? (
                        <div className="disclosure-card disclosure-preview">
                          <div className="disclosure-card-heading"><strong>Review before sharing</strong><span>Only this recipient</span></div>
                          <p className="disclosure-explainer">You control what this person can see. Approving shares the following saved opportunity details with this chat only. It does not make them public or share them with other matches.</p>
                          <dl>{disclosureEntries(disclosurePreview).map(([key, value]) => <div key={key}><dt>{readableLabel(key)}</dt><dd>{formatFactValue(value)}</dd></div>)}</dl>
                          <button className="discovery-search" onClick={() => void approveOpportunityDisclosure()} disabled={disclosureApproving}>{disclosureApproving ? "Approving…" : "Approve and share with this person"}</button>
                        </div>
                      ) : (
                        <p className="disclosure-private-note">Opportunity details remain private unless the owner explicitly approves sharing them in this chat.</p>
                      )}
                      <div className="inbox-message-list">
                        {chatLoading && threadMessages.length === 0 ? <div className="discovery-notice">Loading messages…</div> : threadMessages.map((message) => (
                          <div className={`inbox-message-row ${message.is_mine ? "mine" : ""}`} key={message.id}>
                            <div className="inbox-message-bubble">{message.content}<span>{new Date(message.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</span></div>
                          </div>
                        ))}
                      </div>
                      <form className="inbox-composer" onSubmit={sendInboxMessage}>
                        <textarea value={chatDraft} onChange={(event) => setChatDraft(event.target.value)} enterKeyHint="send" onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendInboxMessage(); } }} rows={2} maxLength={8000} placeholder="Write a message…" aria-label="Write a private message" />
                        <button className="discovery-search" type="submit" disabled={!chatDraft.trim() || chatSending}>{chatSending ? "Sending…" : "Send message"} <ArrowUp size={14} /></button>
                      </form>
                    </section>
                  ) : (
                    <>
                      <section className="inbox-section">
                        <div className="section-heading"><h3>Requests</h3><span>{messageRequests.length}</span></div>
                        {messageRequests.length === 0 ? <div className="discovery-notice">No message requests yet. When someone contacts you through Discovery, their request will appear here.</div> : messageRequests.map((item) => (
                          <article className="inbox-request-card" key={item.id}>
                            <div className="match-topline"><div><strong>{item.direction === "incoming" ? "Incoming request" : "Request sent"}</strong><p>{item.direction === "outgoing" ? item.opportunity?.summary ?? "Your opportunity" : "Private message request"}</p></div><span className="row-count">{readableLabel(item.status)}</span></div>
                            <div className="inbox-person-summary">
                              <div className="inbox-person-avatar">{(item.otherPerson?.display_name || "A").slice(0, 1).toUpperCase()}</div>
                              <div className="inbox-person-details">
                                <strong>{item.otherPerson?.display_name || "AURACLE member"}</strong>
                                <span>{item.otherPerson?.headline || "No public profile available"}</span>
                                {item.otherPerson?.bio && <small>{item.otherPerson.bio.slice(0, 180)}{item.otherPerson.bio.length > 180 ? "…" : ""}</small>}
                                {item.otherPerson?.location_label && <small>{item.otherPerson.location_label}</small>}
                                {(item.otherPerson?.skills?.length ?? 0) > 0 && <small>Skills: {item.otherPerson!.skills.slice(0, 5).join(" · ")}</small>}
                                {item.otherPerson?.slug && <Link className="inbox-profile-link" href={`/p/${encodeURIComponent(item.otherPerson.slug)}`}>View public profile <ArrowUpRight size={12} /></Link>}
                              </div>
                            </div>
                            <p className="request-message">{item.message}</p>
                            {item.direction === "incoming" && item.status === "pending" && <div className="match-actions"><button className="record-action muted" onClick={() => void respondToMessageRequest(item.id, "decline")}>Decline</button><button className="record-action" onClick={() => void respondToMessageRequest(item.id, "accept")}>Accept and reply</button></div>}
                            {item.status === "accepted" && item.threadId && <div className="match-actions"><button className="record-action" onClick={() => void openInboxThread(item.threadId!)}>Reply in chat <ArrowUpRight size={13} /></button></div>}
                            {item.direction === "incoming" && item.status === "declined" && <p className="discovery-note">You declined this request.</p>}
                          </article>
                        ))}
                      </section>
                      <section className="inbox-section">
                        <div className="section-heading"><h3>Chats</h3><span>{inboxThreads.length}</span></div>
                        {inboxThreads.length === 0 ? <div className="discovery-notice">Accepted requests will become private chats here. You can start messaging after accepting a request.</div> : inboxThreads.map((thread) => (
                          <button className="inbox-thread-card" key={thread.id} onClick={() => void openInboxThread(thread.id)}>
                            <span className="inbox-thread-avatar">{(thread.otherPerson?.display_name || "A").slice(0, 1).toUpperCase()}</span>
                            <span className="inbox-thread-copy"><strong>{thread.otherPerson?.display_name || "AURACLE member"}</strong><small>{thread.otherPerson?.headline || thread.opportunity?.summary || "Private conversation"}</small><span>{thread.last_message_is_mine ? "You: " : ""}{thread.last_message || "Open chat to reply"}</span></span>
                            <time>{new Date(thread.last_message_at).toLocaleDateString()}</time>
                          </button>
                        ))}
                      </section>
                    </>
                  )}
                </>
              )}
            </div>
          ) : showDiscover ? (
            <div className="discovery-panel">
              <div className="discovery-heading">
                <p className="eyebrow">AURACLE DISCOVERY</p>
                <h1>Find the right people.</h1>
                <p>Search uses confirmed, explicitly discoverable facts and published public profile details only when the member separately enables profile matching.</p>
              </div>
              {!authenticated ? <div className="engine-notice"><ShieldCheck size={15} /><div><strong>Sign in to discover matches.</strong><p>Discovery is tied to your private AURACLE account.</p></div></div> : (
                <>
                  <label className="discovery-label" htmlFor="discovery-query">What are you looking for?</label>
                  <form className="discovery-query-form" onSubmit={(event) => { event.preventDefault(); void searchMatches(); }}>
                    <input id="discovery-query" className="discovery-select" type="search" value={discoveryQuery}
                      onChange={(event) => { setDiscoveryQuery(event.target.value); setDiscoveryError(""); }}
                      placeholder="e.g. Find me a software engineer" maxLength={500} />
                    <button className="discovery-search" type="submit" disabled={!discoveryQuery.trim() || discoveryLoading}>
                      <Compass size={16} /> {discoveryLoading ? "Searching…" : "Search"}
                    </button>
                  </form>
                  {opportunityDrafts.some((item) => ["draft_ready", "owner_confirmed"].includes(item.status)) && (
                    <details className="discovery-saved-opportunities">
                      <summary>Or use a saved opportunity</summary>
                      <select className="discovery-select" value={discoveryOpportunityId} onChange={(event) => {
                        const selected = opportunityDrafts.find((item) => item.id === event.target.value);
                        setDiscoveryOpportunityId(event.target.value);
                        if (selected) setDiscoveryQuery(selected.summary);
                      }}>
                        <option value="">Choose a saved opportunity</option>
                        {opportunityDrafts.filter((item) => ["draft_ready", "owner_confirmed"].includes(item.status)).map((item) => <option key={item.id} value={item.id}>{item.summary.slice(0, 100)}</option>)}
                      </select>
                    </details>
                  )}
                  <p className="discovery-note">Fit scores are ranking aids, not guarantees, endorsements or independent verification. Missing information remains an unknown.</p>
                  {discoveryError && <div className="discovery-notice" role="status">{discoveryError}</div>}
                  {externalDiscoveryMeta && (
                    <div className="discovery-note">
                      <strong>Public-source discovery</strong>
                      <p>{externalDiscoveryMeta.note}</p>
                      {externalDiscoveryMeta.searchedSources.length > 0 && <p>Sources searched: {externalDiscoveryMeta.searchedSources.join(", ")}</p>}
                      {externalDiscoveryMeta.warnings.map((warning, index) => <p key={`external-warning-${index}`}>{warning}</p>)}
                    </div>
                  )}
                  {freeDiscoveryResults.length > 0 && (
                    <div className="discovery-results">
                      <div className="section-heading"><h3>AURACLE members</h3><span>{freeDiscoveryResults.length} found</span></div>
                      {freeDiscoveryResults.map((match) => (
                        <article className="match-card" key={match.publicProfileUrl}>
                          <div className="match-topline"><div><strong>{match.displayName}</strong><p>AURACLE member · published profile</p></div><span className="match-score">{match.score}%</span></div>
                          {match.headline && <p>{match.headline}</p>}
                          {match.bio && <p>{match.bio}</p>}
                          {match.location && <p className="discovery-note">{match.location}</p>}
                          {match.skills?.length ? <p className="discovery-note">Skills: {match.skills.slice(0, 8).join(" · ")}</p> : null}
                          {match.services?.length ? <p className="discovery-note">Services: {match.services.slice(0, 8).join(" · ")}</p> : null}
                          {match.products?.length ? <p className="discovery-note">Products: {match.products.slice(0, 8).join(" · ")}</p> : null}
                          {match.experience && <p>{match.experience}</p>}
                          {match.matchedCriteria.length > 0 && <p className="discovery-note">Matches: {match.matchedCriteria.join(" · ")}</p>}
                          {match.unknowns.length > 0 && <p className="match-unknowns">Not established: {match.unknowns.join(" · ")}</p>}
                          {match.conflicts.length > 0 && <p className="match-unknowns">Conflicts: {match.conflicts.join(" · ")}</p>}
                          <Link className="record-action" href={match.publicProfileUrl}>View public profile <ArrowUpRight size={14} /></Link>
                        </article>
                      ))}
                    </div>
                  )}
                  {externalDiscoveryResults.length > 0 && (
                    <div className="discovery-results">
                      <div className="section-heading"><h3>People found outside AURACLE</h3><span>{externalDiscoveryResults.length} found</span></div>
                      {externalDiscoveryResults.map((match) => (
                        <article className="match-card" key={match.id}>
                          <div className="match-topline">
                            <div><strong>{match.displayName}</strong><p>Public record · {match.source} · identity confidence: {match.identityConfidence}</p></div>
                            <span className="match-score">{match.score}%</span>
                          </div>
                          <div className="match-score-track"><span style={{ width: `${Math.max(0, Math.min(100, match.score))}%` }} /></div>
                          {match.reasons.length > 0 && <div className="match-reasons"><strong>Why this may fit</strong><ul>{match.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul></div>}
                          {match.unknowns.length > 0 && <p className="match-unknowns">Still to confirm: {match.unknowns.join(" · ")}</p>}
                          <p className="discovery-note">This is a public-source record, not an AURACLE member or independently verified identity. Last checked: {match.lastCheckedAt ? new Date(match.lastCheckedAt).toLocaleDateString() : "unknown"}.</p>
                          <div className="match-actions">
                            <a className="record-action" href={match.profileUrl} target="_blank" rel="noreferrer">View public profile <ArrowUpRight size={14} /></a>
                            <a className="record-action muted" href={match.sourceUrl} target="_blank" rel="noreferrer">View source record</a>
                          </div>
                          {match.contacts.length > 0 && <div className="match-reasons"><strong>Public contact routes</strong><ul>{match.contacts.map((contact) => <li key={`${contact.channel}-${contact.value}`}>{contact.channel}: <a href={contact.sourceUrl} target="_blank" rel="noreferrer">source listing</a></li>)}</ul></div>}
                          <p className="discovery-note">AURACLE messaging is not available for external profiles. Contact only through a route the person has publicly provided for this purpose.</p>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
          <>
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
                  <div className="message-bubble">
                    {message.text}
                    <span className="message-time">{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}{message.deliveryStatus === "sending" ? " · Sending…" : message.deliveryStatus === "failed" ? " · Not sent" : ""}</span>
                    {message.role === "assistant" && message.profileAction && (
                      <div className="chat-profile-action-card">
                        <div className="chat-profile-action-copy"><strong>{message.profileAction.status === "saved_private_draft" ? "Your profile draft is ready" : "Your profile update is ready to review"}</strong><p>{message.profileAction.message}</p></div>
                        <button className="record-action chat-review-profile" onClick={() => openIntelligence()}>Review profile <ArrowUpRight size={14} /></button>
                      </div>
                    )}
                    {message.role === "assistant" && message.publicProfileMatches && message.publicProfileMatches.length > 0 && (
                      <div className="chat-discovery-actions">
                        <div className="chat-discovery-heading">
                          <strong>People and providers matching your request</strong>
                          <span>{message.publicProfileMatches.length} relevant {message.publicProfileMatches.length === 1 ? "profile" : "profiles"}</span>
                        </div>
                        {message.publicProfileMatches.map((match) => (
                          <div className="chat-match-action-card" key={match.publicProfileUrl}>
                            <div className="chat-match-action-top">
                              <strong>{match.displayName}</strong>
                              <span>{match.score}% criteria fit</span>
                            </div>
                            {match.headline && <p>{match.headline}</p>}
                            {match.bio && <p>{match.bio}</p>}
                            {match.location && <p>{match.location}</p>}
                            {match.skills && match.skills.length > 0 && <p>Skills: {match.skills.slice(0, 8).join(" · ")}</p>}
                            {match.services && match.services.length > 0 && <p>Services: {match.services.slice(0, 8).join(" · ")}</p>}
                            {match.products && match.products.length > 0 && <p>Products: {match.products.slice(0, 8).join(" · ")}</p>}
                            {match.experience && <p>{match.experience}</p>}
                            {match.matchedCriteria.length > 0 && <p>Matches: {match.matchedCriteria.join(" · ")}</p>}
                            {match.unknowns.length > 0 && <p className="chat-match-unknowns">Not established: {match.unknowns.join(" · ")}</p>}
                            {match.conflicts.length > 0 && <p className="chat-match-unknowns">Conflicts: {match.conflicts.join(" · ")}</p>}
                            <Link className="record-action" href={match.publicProfileUrl}>View public profile <ArrowUpRight size={14} /></Link>
                          </div>
                        ))}
                      </div>
                    )}
                    {message.role === "assistant" && message.externalMatches && message.externalMatches.length > 0 && (
                      <div className="chat-discovery-actions">
                        <div className="chat-discovery-heading">
                          <strong>Found outside AURACLE</strong>
                          <span>{message.externalMatches.length} public {message.externalMatches.length === 1 ? "record" : "records"}</span>
                        </div>
                        {message.externalMatches.map((match) => (
                          <div className="chat-match-action-card" key={match.id}>
                            <div className="chat-match-action-top">
                              <strong>{match.displayName}</strong>
                              <span>External · {match.identityConfidence} identity confidence</span>
                            </div>
                            {match.biography && <p>{match.biography}</p>}
                            {match.location && <p>{match.location}</p>}
                            {match.capabilities.length > 0 && <p>Recorded capabilities: {match.capabilities.slice(0, 6).join(" · ")}</p>}
                            <p className="chat-match-unknowns">This is a public-source record, not an AURACLE member profile. Identity and current availability have not been independently confirmed.</p>
                            <div className="chat-match-links">
                              <a className="record-action" href={match.profileUrl} target="_blank" rel="noreferrer">Open public profile <ArrowUpRight size={14} /></a>
                              <a className="record-action" href={match.sourceUrl} target="_blank" rel="noreferrer">View source <ArrowUpRight size={14} /></a>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {message.role === "assistant" && message.discoveryMatches && message.discoveryMatches.length > 0 && (
                      <div className="chat-discovery-actions">
                        <div className="chat-discovery-heading"><strong>Matches found</strong><span>{message.discoveryMatches.length} potential {message.discoveryMatches.length === 1 ? "match" : "matches"}</span></div>
                        {message.discoveryMatches.map((match, index) => (
                          <div className="chat-match-action-card" key={match.id}>
                            <div className="chat-match-action-top"><strong>Potential match {index + 1}</strong><span>{match.adjustedScore}% fit</span></div>
                            {match.reasons.length > 0 && <ul>{match.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
                            {match.unknowns.length > 0 && <p className="chat-match-unknowns">To confirm: {match.unknowns.join(" · ")}</p>}
                            {match.contactStatus === "accepted" ? (
                              <button className="record-action" onClick={() => { setShowInbox(true); setShowDiscover(false); setShowIntelligence(false); setActiveInboxThreadId(""); void loadInbox(); }}>Open Inbox to continue chat <ArrowUpRight size={14} /></button>
                            ) : match.contactStatus === "pending" ? (
                              <button className="record-action" onClick={() => { setShowInbox(true); setShowDiscover(false); setShowIntelligence(false); setActiveInboxThreadId(""); void loadInbox(); }}>View pending request <ArrowUpRight size={14} /></button>
                            ) : match.contactStatus === "declined" ? (
                              <div><p className="chat-match-status">A previous request was declined. AURACLE will not automatically resend it.</p><button className="record-action muted" onClick={() => { setShowInbox(true); setShowDiscover(false); setShowIntelligence(false); setActiveInboxThreadId(""); void loadInbox(); }}>View Inbox <ArrowUpRight size={14} /></button></div>
                            ) : chatActionSentIds.includes(match.id) ? (
                              <button className="record-action" onClick={() => { setShowInbox(true); setShowDiscover(false); setShowIntelligence(false); setActiveInboxThreadId(""); void loadInbox(); }}>View sent request <ArrowUpRight size={14} /></button>
                            ) : chatActionMatch === match.id ? (
                              <div className="chat-match-request-editor">
                                <label htmlFor={`chat-request-${match.id}`}>Review your message request</label>
                                <textarea id={`chat-request-${match.id}`} value={chatActionDraft} onChange={(event) => setChatActionDraft(event.target.value)} rows={3} maxLength={4000} />
                                {chatActionError && <p className="chat-match-status" role="alert">{chatActionError}</p>}
                                <div className="match-actions">
                                  <button className="record-action muted" onClick={() => { setChatActionMatch(""); setChatActionError(""); }}>Cancel</button>
                                  <button className="record-action" onClick={() => void sendChatMatchRequest(match.id)} disabled={chatActionSending || !chatActionDraft.trim()}>{chatActionSending ? "Sending…" : "Confirm and send request"}</button>
                                </div>
                              </div>
                            ) : (
                              <button className="record-action chat-send-request" onClick={() => {
                                setChatActionMatch(match.id);
                                setChatActionError("");
                                setChatActionDraft("Hello, I'd like to connect with you on AURACLE. I believe there may be a potential opportunity worth discussing. Would you be open to a conversation?");
                              }}>Send message request <ArrowUpRight size={14} /></button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {sending && <div className="message-row assistant"><div className="message-avatar"><Sparkles size={14} /></div><div className="message-bubble">AURACLE is thinking…</div></div>}
              <div className="followup-area"><span className="followup-label">KEEP GOING</span><div className="followup-chips">{followUps.map((item) => <button key={item} onClick={() => sendMessage(undefined, item)}>{item}<ArrowUpRight size={13} /></button>)}</div></div>
            </div>
          )}
          </>
          )}
        </div>

        {!showDiscover && !showInbox && <div className="composer-wrap">
          <form className="composer" onSubmit={sendMessage}>
            <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); sendMessage(); } }} enterKeyHint="send" autoComplete="off" placeholder="Tell AURACLE what you're looking for..." rows={2} aria-label="Message AURACLE" />
            <div className="composer-bottom">
              <div className="composer-tools"><button type="button" className="tool-button" title="Add context" aria-label="Add context"><Plus size={17} /></button><span className="composer-hint">Your message stays in your control.</span></div>
              <div className="composer-submit"><button type="button" className="voice-button" aria-label="Voice input (coming later)"><AudioLines size={17} /></button><button type="submit" className="send-button" disabled={!draft.trim() || sending} aria-label="Send message"><ArrowUp size={18} /></button></div>
            </div>
          </form>
          <p className="disclaimer">AURACLE can make mistakes. You stay in control of every important action.</p>
        </div>}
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
            {publicProfile.private_draft && (
              <div className="intelligence-section private-profile-draft">
                <div className="section-heading"><h3>Private profile draft</h3><span>Not published</span></div>
                <p className="profile-editor-note">AURACLE has prepared a new version. Your current published profile remains unchanged until you review and save changes.</p>
                {publicProfile.private_draft.profile.headline && <div className="dashboard-row"><strong>Headline</strong><span>{publicProfile.private_draft.profile.headline}</span></div>}
                {publicProfile.private_draft.profile.bio && <div className="dashboard-row"><strong>About</strong><span>{publicProfile.private_draft.profile.bio}</span></div>}
                {publicProfile.private_draft.profile.skills?.length ? <div className="dashboard-row"><strong>Skills</strong><span>{publicProfile.private_draft.profile.skills.join(", ")}</span></div> : null}
                {publicProfile.private_draft.profile.services?.length ? <div className="dashboard-row"><strong>Services</strong><span>{publicProfile.private_draft.profile.services.join(", ")}</span></div> : null}
                {publicProfile.private_draft.evidence?.length > 0 && <p className="record-note">{publicProfile.private_draft.evidence.length} source evidence items saved privately.</p>}
                <div className="record-actions"><span className="record-note">This draft is loaded into the review form below. Your published profile remains unchanged.</span></div>
              </div>
            )}
            <div className="intelligence-section public-profile-editor">
              <div className="section-heading"><h3>{editingPrivateDraft ? "Review private profile draft" : "Public profile"}</h3><span>{editingPrivateDraft ? "Not published" : publicProfile.is_published ? "Published" : "Private draft"}</span></div>
              <p className="profile-editor-note">{editingPrivateDraft ? "Review and edit the generated version. Saving keeps it private; publishing is a separate action and will replace your current public profile only after you approve." : "Choose what other members can see. AURACLE can use this published information for matching only when you separately enable matching below."}</p>
              {profileLoading ? <p className="record-note">Loading profile…</p> : (
                <>
                  {(publicProfile.profile_field_evidence?.length ?? 0) > 0 && (
                    <div className="profile-evidence-panel">
                      <strong>Evidence behind this AI draft</strong>
                      <p className="record-note">These source excerpts are private and visible only to you. They are not published.</p>
                      {publicProfile.profile_field_evidence?.map((item, index) => (
                        <div className="profile-evidence-item" key={item.sourceMessageId + "-" + item.field + "-" + index}>
                          <span>{readableLabel(item.field)}</span>
                          <q>{item.excerpt}</q>
                        </div>
                      ))}
                    </div>
                  )}
                  <label>Display name<input value={publicProfile.display_name} maxLength={100} onChange={(event) => setPublicProfile((p) => ({ ...p, display_name: event.target.value }))} placeholder="How people should know you" /></label>
                  <label>Public profile address<input value={publicProfile.slug} maxLength={48} onChange={(event) => setPublicProfile((p) => ({ ...p, slug: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") }))} placeholder="your-name" /></label>
                  <label>Headline<input value={publicProfile.headline} maxLength={160} onChange={(event) => setPublicProfile((p) => ({ ...p, headline: event.target.value }))} placeholder="e.g. Frontend developer learning AI integrations" /></label>
                  <label>About you<textarea value={publicProfile.bio} maxLength={3000} rows={4} onChange={(event) => setPublicProfile((p) => ({ ...p, bio: event.target.value }))} placeholder="Tell people what you do, what matters to you and what you are looking for." /></label>
                  <label>Location or region<input value={publicProfile.location_label} maxLength={120} onChange={(event) => setPublicProfile((p) => ({ ...p, location_label: event.target.value }))} placeholder="City, region or remote" /></label>
                  <label>Experience level<input value={publicProfile.experience_level} maxLength={120} onChange={(event) => setPublicProfile((p) => ({ ...p, experience_level: event.target.value }))} placeholder="e.g. Beginner, student, experienced professional" /></label>
                  <label>Experience and background<textarea value={publicProfile.experience_summary} maxLength={2000} rows={3} onChange={(event) => setPublicProfile((p) => ({ ...p, experience_summary: event.target.value }))} placeholder="Your experience, projects, learning or practical background" /></label>
                  <label>Availability<input value={publicProfile.availability} maxLength={200} onChange={(event) => setPublicProfile((p) => ({ ...p, availability: event.target.value }))} placeholder="e.g. Immediately, evenings, 10 hours per week" /></label>
                  <label>Skills<input value={publicProfile.skills.join(", ")} onChange={(event) => setPublicProfile((p) => ({ ...p, skills: parseProfileList(event.target.value) }))} placeholder="JavaScript, design, accounting…" /></label>
                  <label>Interests<input value={publicProfile.interests.join(", ")} onChange={(event) => setPublicProfile((p) => ({ ...p, interests: parseProfileList(event.target.value) }))} placeholder="Education, AI, agriculture…" /></label>
                  <label>Languages<input value={publicProfile.languages.join(", ")} onChange={(event) => setPublicProfile((p) => ({ ...p, languages: parseProfileList(event.target.value) }))} placeholder="English, French…" /></label>
                  <label>Services offered<input value={publicProfile.services.join(", ")} onChange={(event) => setPublicProfile((p) => ({ ...p, services: parseProfileList(event.target.value) }))} placeholder="Consulting, repairs, development…" /></label>
                  <label>Products offered<input value={publicProfile.products.join(", ")} onChange={(event) => setPublicProfile((p) => ({ ...p, products: parseProfileList(event.target.value) }))} placeholder="Products you make or sell" /></label>
                  <label>Work preferences<input value={publicProfile.work_preferences.join(", ")} onChange={(event) => setPublicProfile((p) => ({ ...p, work_preferences: parseProfileList(event.target.value) }))} placeholder="Remote, part-time, project-based…" /></label>
                  <label>Portfolio link<input value={publicProfile.portfolio_url} maxLength={500} onChange={(event) => setPublicProfile((p) => ({ ...p, portfolio_url: event.target.value }))} placeholder="https://…" /></label>
                  <label>Website link<input value={publicProfile.website_url} maxLength={500} onChange={(event) => setPublicProfile((p) => ({ ...p, website_url: event.target.value }))} placeholder="https://…" /></label>
                  <label className="profile-matching-toggle"><input type="checkbox" checked={publicProfile.allow_matching} onChange={(event) => setPublicProfile((p) => ({ ...p, allow_matching: event.target.checked }))} /> Allow AURACLE to use this public profile for opportunity matching</label>
                  {profileError && <p className="profile-editor-error" role="alert">{profileError}</p>}
                  {profileSaved && <p className="profile-editor-success">Profile saved.</p>}
                  <div className="record-actions profile-editor-actions">
                    <button className="record-action muted" onClick={() => void savePublicProfile(false)} disabled={profileSaving}>{profileSaving ? "Saving…" : publicProfile.is_published ? "Save changes" : "Save draft"}</button>
                    <button className="record-action" onClick={() => void savePublicProfile(true)} disabled={profileSaving || !publicProfile.display_name.trim()}>{profileSaving ? "Saving…" : publicProfile.is_published ? "Update public profile" : "Publish profile"}</button>
                    {publicProfile.is_published && publicProfile.slug && <a className="record-action" href={`/p/${publicProfile.slug}`} target="_blank" rel="noreferrer">View profile</a>}
                    {publicProfile.is_published && <button className="record-action muted" onClick={() => void savePublicProfile(false, true)} disabled={profileSaving}>Make profile private</button>}
                  </div>
                  <p className="record-note">Publishing makes only the fields above public. It does not publish conversations, private intelligence, contact details or opportunity drafts.</p>
                </>
              )}
            </div>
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
                  {fact.status === "confirmed" && fact.purpose === "opportunity_matching" && <div className="record-actions"><button className={`record-action ${fact.discoverable ? "muted" : ""}`} onClick={() => void submitIntelligenceDecision({ kind: "fact_discovery", factId: fact.id, discoverable: !fact.discoverable })}>{fact.discoverable ? "Stop using for matching" : "Allow matching"}</button></div>}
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
                  {opportunity.status === "owner_confirmed" && <div className="record-actions"><button className="record-action" onClick={() => { setDiscoveryOpportunityId(opportunity.id); setShowIntelligence(false); setShowDiscover(true); }}>Find matches</button></div>}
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
