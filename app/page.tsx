"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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

type RelationshipDiscoveryDraft = {
  discovery_enabled: boolean;
  display_name: string;
  about_me: string;
  gender_identity: string;
  relationship_intent: string;
  height_cm: string;
  height_description: string;
  appearance_description: string;
  location_label: string;
  seeking_gender_identities: string[];
  preferred_height_min_cm: string;
  preferred_height_max_cm: string;
  preferred_appearance_description: string;
  preferred_location_label: string;
};
const emptyRelationshipDiscovery: RelationshipDiscoveryDraft = {
  discovery_enabled: false, display_name: "", about_me: "", gender_identity: "",
  relationship_intent: "", height_cm: "", height_description: "", appearance_description: "",
  location_label: "", seeking_gender_identities: [], preferred_height_min_cm: "",
  preferred_height_max_cm: "", preferred_appearance_description: "", preferred_location_label: "",
};
type ProfileFieldEvidence = { field: string; sourceMessageId: string; excerpt: string; basis: string };
type PublicProfileDraft = {
  slug: string; display_name: string; headline: string; bio: string; location_label: string;
  experience_summary: string; experience_level: string; availability: string; skills: string[]; interests: string[]; languages: string[];
  services: string[]; products: string[]; work_preferences: string[];
  portfolio_url: string; website_url: string; is_published: boolean; allow_matching: boolean; profile_field_evidence?: ProfileFieldEvidence[];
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
  const [relationshipProfile, setRelationshipProfile] = useState<RelationshipDiscoveryDraft>(emptyRelationshipDiscovery);
  const [relationshipLoading, setRelationshipLoading] = useState(true);
  const [relationshipSaving, setRelationshipSaving] = useState(false);
  const [relationshipError, setRelationshipError] = useState("");
  const [relationshipSaved, setRelationshipSaved] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSaved, setProfileSaved] = useState(false);
  const [intelligenceLoading, setIntelligenceLoading] = useState(false);
  const [intelligenceError, setIntelligenceError] = useState("");
  const [discoveryResults, setDiscoveryResults] = useState<DiscoveryResult[]>([]);
  const [discoveryOpportunityId, setDiscoveryOpportunityId] = useState("");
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

  useEffect(() => {
    if (!showIntelligence || !authenticated) return;
    let cancelled = false;
    fetch("/api/profile", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load your public profile.");
        return response.json() as Promise<{ profile: PublicProfileDraft | null }>;
      })
      .then((data) => {
        if (!cancelled) setPublicProfile({ ...emptyPublicProfile, ...(data.profile ?? {}) });
      })
      .catch(() => {
        if (!cancelled) setProfileError("Your public profile could not be loaded.");
      })
      .finally(() => { if (!cancelled) setProfileLoading(false); });
    return () => { cancelled = true; };
  }, [showIntelligence, authenticated]);

  useEffect(() => {
    if (!showIntelligence || !authenticated) return;
    let cancelled = false;
    fetch("/api/relationship-discovery", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load relationship discovery settings.");
        return response.json() as Promise<{ profile: Record<string, unknown> | null }>;
      })
      .then((data) => {
        if (cancelled) return;
        const profile = data.profile ?? {};
        setRelationshipProfile({
          ...emptyRelationshipDiscovery,
          ...profile,
          height_cm: profile.height_cm === null || profile.height_cm === undefined ? "" : String(profile.height_cm),
          preferred_height_min_cm: profile.preferred_height_min_cm === null || profile.preferred_height_min_cm === undefined ? "" : String(profile.preferred_height_min_cm),
          preferred_height_max_cm: profile.preferred_height_max_cm === null || profile.preferred_height_max_cm === undefined ? "" : String(profile.preferred_height_max_cm),
          seeking_gender_identities: Array.isArray(profile.seeking_gender_identities) ? profile.seeking_gender_identities as string[] : [],
        } as RelationshipDiscoveryDraft);
      })
      .catch((error) => { if (!cancelled) setRelationshipError(error instanceof Error ? error.message : "Unable to load relationship discovery."); })
      .finally(() => { if (!cancelled) setRelationshipLoading(false); });
    return () => { cancelled = true; };
  }, [showIntelligence, authenticated]);

  async function saveRelationshipProfile() {
    if (relationshipSaving) return;
    setRelationshipSaving(true);
    setRelationshipError("");
    setRelationshipSaved(false);
    try {
      const response = await fetch("/api/relationship-discovery", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...relationshipProfile,
          height_cm: relationshipProfile.height_cm.trim() ? Number(relationshipProfile.height_cm) : null,
          preferred_height_min_cm: relationshipProfile.preferred_height_min_cm.trim() ? Number(relationshipProfile.preferred_height_min_cm) : null,
          preferred_height_max_cm: relationshipProfile.preferred_height_max_cm.trim() ? Number(relationshipProfile.preferred_height_max_cm) : null,
        }),
      });
      const data = await response.json() as { error?: string; profile?: Record<string, unknown> };
      if (!response.ok || !data.profile) throw new Error(data.error || "Unable to save relationship discovery.");
      const profile = data.profile;
      setRelationshipProfile({
        ...emptyRelationshipDiscovery,
        ...profile,
        height_cm: profile.height_cm === null || profile.height_cm === undefined ? "" : String(profile.height_cm),
        preferred_height_min_cm: profile.preferred_height_min_cm === null || profile.preferred_height_min_cm === undefined ? "" : String(profile.preferred_height_min_cm),
        preferred_height_max_cm: profile.preferred_height_max_cm === null || profile.preferred_height_max_cm === undefined ? "" : String(profile.preferred_height_max_cm),
        seeking_gender_identities: Array.isArray(profile.seeking_gender_identities) ? profile.seeking_gender_identities as string[] : [],
      } as RelationshipDiscoveryDraft);
      setRelationshipSaved(true);
    } catch (error) {
      setRelationshipError(error instanceof Error ? error.message : "Unable to save relationship discovery.");
    } finally {
      setRelationshipSaving(false);
    }
  }

  async function savePublicProfile(publish: boolean, unpublish = false) {
    if (profileSaving) return;
    setProfileSaving(true);
    setProfileError("");
    setProfileSaved(false);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...publicProfile, is_published: unpublish ? false : publish ? true : publicProfile.is_published, allow_matching: unpublish ? false : publicProfile.allow_matching }),
      });
      const data = await response.json() as { error?: string; profile?: PublicProfileDraft };
      if (!response.ok || !data.profile) throw new Error(data.error || "Unable to save your profile.");
      setPublicProfile({ ...emptyPublicProfile, ...data.profile });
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
    if (!discoveryOpportunityId) return;
    setDiscoveryLoading(true);
    setDiscoveryError("");
    setDiscoveryResults([]);
    setActiveMessageMatch("");
    try {
      const response = await fetch("/api/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opportunityId: discoveryOpportunityId }),
      });
      const data = await response.json() as { error?: string; results?: DiscoveryResult[] };
      if (!response.ok) throw new Error(data.error || "Unable to search for matches.");
      setDiscoveryResults(Array.isArray(data.results) ? data.results : []);
      if (!data.results?.length) setDiscoveryError("No eligible, owner-consented matches were found yet. This is not proof that no suitable people exist; more members may need to confirm and share relevant facts.");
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
          <button className={`side-link ${!showDiscover && !showInbox ? "active" : ""}`} onClick={() => { setShowDiscover(false); setShowInbox(false); }}><MessageCircle size={17} /><span>Ask AURACLE</span></button>
          <button className="side-link" onClick={() => { setIntelligenceLoading(true); setShowIntelligence(true); }}><Sparkles size={17} /><span>My intelligence</span></button>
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

        <div className={`conversation ${hasMessages ? "conversation-active" : ""}`}>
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
                  <label className="discovery-label" htmlFor="discovery-opportunity">Choose an opportunity</label>
                  <select id="discovery-opportunity" className="discovery-select" value={discoveryOpportunityId} onChange={(event) => { setDiscoveryOpportunityId(event.target.value); setDiscoveryResults([]); }}>
                    <option value="">Select an opportunity</option>
                    {opportunityDrafts.map((item) => <option key={item.id} value={item.id}>{item.summary.slice(0, 100)} — {readableLabel(item.status)}</option>)}
                  </select>
                  {discoveryOpportunityId && !["draft_ready", "owner_confirmed"].includes(opportunityDrafts.find((item) => item.id === discoveryOpportunityId)?.status ?? "") && (
                    <p className="discovery-note">This opportunity needs more clarification before it can be searched. Review it in My intelligence.</p>
                  )}
                  <button className="discovery-search" onClick={() => void searchMatches()} disabled={!discoveryOpportunityId || discoveryLoading || !["draft_ready", "owner_confirmed"].includes(opportunityDrafts.find((item) => item.id === discoveryOpportunityId)?.status ?? "")}>
                    <Compass size={16} /> {discoveryLoading ? "Searching…" : "Search for matches"}
                  </button>
                  <p className="discovery-note">Fit scores are ranking aids, not guarantees, endorsements or independent verification. Missing information remains an unknown.</p>
                  {discoveryError && <div className="discovery-notice" role="status">{discoveryError}</div>}
                  {discoveryResults.length > 0 && (
                    <div className="discovery-results">
                      <div className="section-heading"><h3>Potential matches</h3><span>{discoveryResults.length} found</span></div>
                      {discoveryResults.map((match, index) => (
                        <article className="match-card" key={match.id}>
                          <div className="match-topline"><div><strong>Potential match {index + 1}</strong><p>AURACLE member · identity is not shown in discovery results</p></div><span className="match-score">{match.adjustedScore}%</span></div>
                          <div className="match-score-track"><span style={{ width: `${match.adjustedScore}%` }} /></div>
                          {match.reasons.length > 0 && <div className="match-reasons"><strong>Why this may fit</strong><ul>{match.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul></div>}
                          {match.unknowns.length > 0 && <p className="match-unknowns">Still to confirm: {match.unknowns.join(" · ")}</p>}
                          {sentRequestIds.includes(match.id) ? <div className="request-sent">Message request sent</div> : activeMessageMatch === match.id ? (
                            <div className="message-request-editor">
                              <label htmlFor={`request-${match.id}`}>Review your message</label>
                              <textarea id={`request-${match.id}`} value={messageRequestDraft} onChange={(event) => setMessageRequestDraft(event.target.value)} rows={4} maxLength={4000} />
                              <div className="match-actions"><button className="record-action muted" onClick={() => setActiveMessageMatch("")}>Cancel</button><button className="discovery-search" onClick={() => void sendMessageRequest(match.id)} disabled={sendingRequest || !messageRequestDraft.trim()}>{sendingRequest ? "Sending…" : "Send message request"}</button></div>
                            </div>
                          ) : opportunityDrafts.find((item) => item.id === discoveryOpportunityId)?.status !== "owner_confirmed" ? (
                            <p className="discovery-note">Confirm this opportunity in My intelligence before sending a message request.</p>
                          ) : (
                            <button className="discovery-search" onClick={() => {
                              setActiveMessageMatch(match.id);
                              setMessageRequestDraft("Hello, I'd like to connect with you on AURACLE. I came across your profile and would like to discuss a possible opportunity. Would you be open to chatting?");
                            }}>Send message request</button>
                          )}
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
                        <button className="record-action chat-review-profile" onClick={() => { setShowDiscover(false); setShowInbox(false); setShowIntelligence(true); setProfileError(""); }}>Review profile <ArrowUpRight size={14} /></button>
                      </div>
                    )}
                    {message.role === "assistant" && message.publicProfileMatches && message.publicProfileMatches.length > 0 && (
                      <div className="chat-discovery-actions">
                        <div className="chat-discovery-heading">
                          <strong>Public profiles found</strong>
                          <span>{message.publicProfileMatches.length} relevant {message.publicProfileMatches.length === 1 ? "profile" : "profiles"}</span>
                        </div>
                        {message.publicProfileMatches.map((match, index) => (
                          <div className="chat-match-action-card" key={match.publicProfileUrl}>
                            <div className="chat-match-action-top">
                              <strong>{match.displayName}</strong>
                              <span>{index + 1} of {message.publicProfileMatches?.length}</span>
                            </div>
                            {match.headline && <p>{match.headline}</p>}
                            {match.bio && <p>{match.bio}</p>}
                            {match.location && <p>{match.location}</p>}
                            {match.skills && match.skills.length > 0 && <p>{match.skills.slice(0, 8).join(" · ")}</p>}
                            {match.experience && <p>{match.experience}</p>}
                            <Link className="record-action" href={match.publicProfileUrl}>View public profile <ArrowUpRight size={14} /></Link>
                          </div>
                        ))}
                      </div>
                    )}
                    {message.role === "assistant" && message.relationshipMatches && message.relationshipMatches.length > 0 && (
                      <div className="chat-discovery-actions">
                        <div className="chat-discovery-heading"><strong>Relationship matches</strong><span>{message.relationshipMatches.length} opted-in {message.relationshipMatches.length === 1 ? "member" : "members"}</span></div>
                        {message.relationshipMatches.map((match, index) => (
                          <div className="chat-match-action-card" key={match.displayName + "-" + index}>
                            <div className="chat-match-action-top"><strong>{match.displayName}</strong><span>{match.score}% criteria fit</span></div>
                            {match.aboutMe && <p>{match.aboutMe}</p>}
                            <p>{[match.genderIdentity, match.heightDescription, match.heightCm ? `${match.heightCm} cm` : "", match.appearanceDescription, match.relationshipIntent, match.location].filter(Boolean).join(" · ")}</p>
                            {match.matchedCriteria.length > 0 && <p>Matches: {match.matchedCriteria.join(" · ")}</p>}
                            {match.unknowns.length > 0 && <p className="chat-match-unknowns">Not provided: {match.unknowns.join(" · ")}</p>}
                            {match.conflicts.length > 0 && <p className="chat-match-status">Does not match: {match.conflicts.join(" · ")}</p>}
                            {match.publicProfileUrl && <Link className="record-action" href={match.publicProfileUrl}>View public profile <ArrowUpRight size={14} /></Link>}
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
            <div className="intelligence-section public-profile-editor">
              <div className="section-heading"><h3>Public profile</h3><span>{publicProfile.is_published ? "Published" : "Private draft"}</span></div>
              <p className="profile-editor-note">Choose what other members can see. AURACLE can use this published information for matching only when you separately enable matching below.</p>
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
            <div className="intelligence-section public-profile-editor relationship-discovery-editor">
              <div className="section-heading"><h3>Relationship discovery</h3><span>{relationshipProfile.discovery_enabled ? "Opted in" : "Off"}</span></div>
              <p className="profile-editor-note">A separate dating and relationship matching space. This profile is private and is shown only within Relationship Discovery to members who have also opted in. It is never added to your ordinary public profile.</p>
              {relationshipLoading ? <p className="record-note">Loading relationship settings…</p> : (
                <>
                  <label>Display name<input value={relationshipProfile.display_name} maxLength={100} onChange={(event) => setRelationshipProfile((p) => ({ ...p, display_name: event.target.value }))} placeholder="Name shown in relationship discovery" /></label>
                  <label>About me<textarea value={relationshipProfile.about_me} maxLength={1200} rows={3} onChange={(event) => setRelationshipProfile((p) => ({ ...p, about_me: event.target.value }))} placeholder="A short introduction you are comfortable sharing with opted-in members" /></label>
                  <label>How do you describe your gender identity?<input value={relationshipProfile.gender_identity} maxLength={100} onChange={(event) => setRelationshipProfile((p) => ({ ...p, gender_identity: event.target.value }))} placeholder="Optional — self-described" /></label>
                  <label>What kind of relationship are you open to?<input value={relationshipProfile.relationship_intent} maxLength={120} onChange={(event) => setRelationshipProfile((p) => ({ ...p, relationship_intent: event.target.value }))} placeholder="e.g. Long-term relationship, getting to know someone" /></label>
                  <label>Height (cm, optional)<input type="number" min={100} max={250} value={relationshipProfile.height_cm} onChange={(event) => setRelationshipProfile((p) => ({ ...p, height_cm: event.target.value }))} placeholder="e.g. 175" /></label>
                  <label>How would you describe your height?<input value={relationshipProfile.height_description} maxLength={100} onChange={(event) => setRelationshipProfile((p) => ({ ...p, height_description: event.target.value }))} placeholder="e.g. Tall, average height, short" /></label>
                  <label>Appearance or complexion description (optional)<input value={relationshipProfile.appearance_description} maxLength={500} onChange={(event) => setRelationshipProfile((p) => ({ ...p, appearance_description: event.target.value }))} placeholder="Only what you choose to describe about yourself" /></label>
                  <label>Location or region<input value={relationshipProfile.location_label} maxLength={120} onChange={(event) => setRelationshipProfile((p) => ({ ...p, location_label: event.target.value }))} placeholder="City, region or open to long distance" /></label>
                  <label>Who are you open to meeting? (gender identities, optional)<input value={relationshipProfile.seeking_gender_identities.join(", ")} onChange={(event) => setRelationshipProfile((p) => ({ ...p, seeking_gender_identities: parseProfileList(event.target.value).slice(0, 12) }))} placeholder="Self-described identities, comma separated" /></label>
                  <label>Preferred minimum height (cm, optional)<input type="number" min={100} max={250} value={relationshipProfile.preferred_height_min_cm} onChange={(event) => setRelationshipProfile((p) => ({ ...p, preferred_height_min_cm: event.target.value }))} placeholder="Optional" /></label>
                  <label>Preferred maximum height (cm, optional)<input type="number" min={100} max={250} value={relationshipProfile.preferred_height_max_cm} onChange={(event) => setRelationshipProfile((p) => ({ ...p, preferred_height_max_cm: event.target.value }))} placeholder="Optional" /></label>
                  <label>Other preferences about appearance (optional)<input value={relationshipProfile.preferred_appearance_description} maxLength={300} onChange={(event) => setRelationshipProfile((p) => ({ ...p, preferred_appearance_description: event.target.value }))} placeholder="Optional, self-described preferences" /></label>
                  <label>Preferred location or distance (optional)<input value={relationshipProfile.preferred_location_label} maxLength={120} onChange={(event) => setRelationshipProfile((p) => ({ ...p, preferred_location_label: event.target.value }))} placeholder="e.g. Same city, anywhere in Nigeria" /></label>
                  <label className="profile-matching-toggle"><input type="checkbox" checked={relationshipProfile.discovery_enabled} onChange={(event) => setRelationshipProfile((p) => ({ ...p, discovery_enabled: event.target.checked }))} /> I explicitly opt into Relationship Discovery and agree that the fields above may be shown to other opted-in members for relationship matching.</label>
                  {relationshipError && <p className="profile-editor-error" role="alert">{relationshipError}</p>}
                  {relationshipSaved && <p className="profile-editor-success">Relationship settings saved.</p>}
                  <div className="record-actions profile-editor-actions"><button className="record-action" onClick={() => void saveRelationshipProfile()} disabled={relationshipSaving}>{relationshipSaving ? "Saving…" : "Save relationship settings"}</button></div>
                  <p className="record-note">You can switch discovery off at any time. Turning it off removes you from future relationship searches. AURACLE does not infer your attributes from photos or your public profile.</p>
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
