"use client";

import { useCallback, useEffect, useState } from "react";

type StoredMessage = { id: string; role: "assistant" | "user"; content: string; created_at: string; action_payload?: { discoveryMatches?: ConversationDiscoveryMatch[]; publicProfileMatches?: ConversationPublicProfileMatch[]; externalMatches?: ConversationExternalMatch[]; profileAction?: ConversationProfileAction | null } | null };
type StoredConversation = { id: string; title: string; created_at: string; updated_at: string };
export type ConversationDiscoveryMatch = {
  id: string;
  label: string;
  score: number;
  fairnessAdjustment: number;
  adjustedScore: number;
  reasons: string[];
  unknowns: string[];
  contactStatus?: "not_contacted" | "pending" | "accepted" | "declined" | string;
};
export type ConversationPublicProfileMatch = {
  displayName: string;
  headline: string | null;
  bio: string | null;
  location: string | null;
  skills: string[] | null;
  services: string[] | null;
  products: string[] | null;
  experience: string | null;
  publicProfileUrl: string;
  score: number;
  matchedCriteria: string[];
  unknowns: string[];
  conflicts: string[];
};
export type ConversationExternalMatch = {
  id: string;
  displayName: string;
  profileUrl: string;
  source: string;
  sourceUrl: string;
  lastCheckedAt: string;
  freshness: string;
  identityConfidence: string;
  capabilities: string[];
  biography: string | null;
  location: string | null;
  evidence: Array<{ claim: string; kind: string; epistemicStatus: string; sourceUrl: string; observedAt: string }>;
  contacts: Array<{ channel: string; value: string; sourceUrl: string }>;
  connectionAvailable: boolean;
  label: string;
};
export type ConversationProfileAction = { status: "saved_private_draft" | "preview_only"; message: string };
export type ConversationMessage = {
  id: string;
  role: "assistant" | "user";
  text: string;
  createdAt: number;
  discoveryMatches?: ConversationDiscoveryMatch[];
  publicProfileMatches?: ConversationPublicProfileMatch[];
  externalMatches?: ConversationExternalMatch[];
  profileAction?: ConversationProfileAction;
  deliveryStatus?: "sending" | "failed";
};
export type Conversation = { id: string; title: string; messages: ConversationMessage[]; updatedAt: number };

function toConversation(row: StoredConversation): Conversation {
  return { id: row.id, title: row.title, messages: [], updatedAt: new Date(row.updated_at).getTime() };
}

function toMessage(row: StoredMessage): ConversationMessage {
  return {
    id: row.id,
    role: row.role,
    text: row.content,
    createdAt: new Date(row.created_at).getTime(),
    discoveryMatches: row.action_payload?.discoveryMatches ?? undefined,
    publicProfileMatches: row.action_payload?.publicProfileMatches ?? undefined,
    externalMatches: row.action_payload?.externalMatches ?? undefined,
    profileAction: row.action_payload?.profileAction ?? undefined,
  };
}

function mergeMessages(...groups: ConversationMessage[][]): ConversationMessage[] {
  const byId = new Map<string, ConversationMessage>();
  for (const group of groups) {
    for (const message of group) byId.set(message.id, message);
  }
  return [...byId.values()].sort((a, b) => a.createdAt - b.createdAt);
}

function titleFrom(text: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 42 ? clean.slice(0, 39) + "…" : clean || "New conversation";
}

export function usePersistentConversations() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState("");
  const [messagesByConversation, setMessagesByConversation] = useState<Record<string, ConversationMessage[]>>({});
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/conversations", { cache: "no-store" });
      setLoading(true);
      setError("");
      if (response.status === 401) {
        setAuthenticated(false);
        setConversations([]);
        setActiveId("");
        setLoading(false);
        return;
      }
      if (!response.ok) throw new Error("Unable to load your conversations. Please refresh and try again.");
      const payload = await response.json() as { conversations: StoredConversation[] };
      const rows = payload.conversations.map(toConversation);
      setAuthenticated(true);
      setConversations(rows);
      setActiveId((current) => current && rows.some((row) => row.id === current) ? current : rows[0]?.id ?? "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load conversations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void refresh();
    });
    return () => { cancelled = true; };
  }, [refresh]);

  useEffect(() => {
    if (!authenticated || !activeId || messagesByConversation[activeId]) return;
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(`/api/conversations/${encodeURIComponent(activeId)}/messages`, { cache: "no-store" });
        if (!response.ok) throw new Error("Unable to load this conversation.");
        const payload = await response.json() as { messages: StoredMessage[] };
        if (!cancelled) setMessagesByConversation((current) => ({
          ...current,
          [activeId]: mergeMessages(current[activeId] ?? [], payload.messages.map(toMessage)),
        }));
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Unable to load messages.");
      }
    })();
    return () => { cancelled = true; };
  }, [activeId, authenticated, messagesByConversation]);

  const active = conversations.find((item) => item.id === activeId);
  const messages = activeId ? messagesByConversation[activeId] ?? [] : [];

  const startConversation = useCallback(() => {
    setActiveId("");
    setError("");
  }, []);

  const sendMessage = useCallback(async (content: string) => {
    if (!authenticated) {
      setError("Sign in to save conversations to your AURACLE account.");
      return false;
    }
    const optimisticId = `optimistic-${crypto.randomUUID()}`;
    const optimisticMessage: ConversationMessage = {
      id: optimisticId,
      role: "user",
      text: content,
      createdAt: Date.now(),
      deliveryStatus: "sending",
    };
    const creatingConversation = !activeId;
    const temporaryConversationId = creatingConversation ? `temporary-${crypto.randomUUID()}` : activeId;

    // Render the user's message before the first network request starts.
    if (creatingConversation) {
      const temporaryConversation: Conversation = {
        id: temporaryConversationId,
        title: titleFrom(content),
        messages: [],
        updatedAt: Date.now(),
      };
      setConversations((current) => [temporaryConversation, ...current]);
      setActiveId(temporaryConversationId);
    }
    setMessagesByConversation((current) => ({
      ...current,
      [temporaryConversationId]: mergeMessages(current[temporaryConversationId] ?? [], [optimisticMessage]),
    }));
    setError("");
    setSending(true);

    let conversationId = temporaryConversationId;
    try {
      if (creatingConversation) {
        const createResponse = await fetch("/api/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: titleFrom(content) }),
        });
        if (!createResponse.ok) throw new Error("Unable to create a conversation. Please try again.");
        const payload = await createResponse.json() as { conversation: StoredConversation };
        conversationId = payload.conversation.id;
        const newConversation = toConversation(payload.conversation);
        setConversations((current) => [
          newConversation,
          ...current.filter((item) => item.id !== temporaryConversationId && item.id !== conversationId),
        ]);
        setMessagesByConversation((current) => {
          const next = { ...current };
          next[conversationId] = (next[temporaryConversationId] ?? []).map((item) =>
            item.id === optimisticId ? { ...item, deliveryStatus: "sending" as const } : item
          );
          delete next[temporaryConversationId];
          return next;
        });
        setActiveId((current) => current === temporaryConversationId ? conversationId : current);
      }

      const response = await fetch(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(payload.error ?? "Unable to save your message.");
      }
      const payload = await response.json() as {
        message: StoredMessage;
        assistantMessage?: StoredMessage;
        aiError?: string;
        discoveryMatches?: ConversationDiscoveryMatch[];
        publicProfileMatches?: ConversationPublicProfileMatch[];
        profileAction?: ConversationProfileAction | null;
      };
      const saved = toMessage(payload.message);
      const assistant = payload.assistantMessage
        ? toMessage({
            ...payload.assistantMessage,
            action_payload: {
              discoveryMatches: payload.discoveryMatches ?? [],
              publicProfileMatches: payload.assistantMessage.action_payload?.publicProfileMatches ?? payload.publicProfileMatches ?? [],
              externalMatches: payload.assistantMessage.action_payload?.externalMatches ?? [],
              profileAction: payload.profileAction ?? payload.assistantMessage.action_payload?.profileAction ?? null,
            },
          })
        : null;
      setMessagesByConversation((current) => ({
        ...current,
        [conversationId]: mergeMessages(
          (current[conversationId] ?? []).filter((item) => item.id !== optimisticId),
          [saved, ...(assistant ? [assistant] : [])],
        ),
      }));
      if (payload.aiError) {
        const messages: Record<string, string> = {
          AI_PROVIDER_RATE_LIMITED: "AURACLE's AI provider is temporarily rate-limited. Your message is saved; please try again shortly.",
          AI_PROVIDER_UNAVAILABLE: "AURACLE could not reach its AI provider. Your message is saved; please try again shortly.",
          AI_PROVIDER_REQUEST_FAILED: "AURACLE's AI provider rejected the request. Your message is saved; please try again.",
          AI_PROVIDER_INVALID_RESPONSE: "AURACLE received an invalid response from its AI provider. Your message is saved; please try again.",
          AI_PROVIDER_EMPTY_RESPONSE: "AURACLE's AI provider returned an empty response. Your message is saved; please try again.",
          ASSISTANT_MESSAGE_PERSISTENCE_FAILED: "AURACLE generated a response but could not save it. Your original message is safe; please retry.",
          ASSISTANT_RESPONSE_FINALIZATION_FAILED: "AURACLE generated a response but could not finish saving its reply. Your original message is safe; please retry.",
          AI_PROVIDER_NOT_CONFIGURED: "AURACLE's AI provider is not configured on the server. Your message is saved.",
        };
        setError(messages[payload.aiError] ?? `Your message was saved, but AURACLE could not complete its response (${payload.aiError}). Please try again.`);
      }
      setConversations((current) => current.map((item) => item.id === conversationId
        ? { ...item, title: item.title === "New conversation" ? titleFrom(content) : item.title, updatedAt: Date.now() }
        : item));
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save your message.");
      setMessagesByConversation((current) => ({
        ...current,
        [conversationId]: (current[conversationId] ?? []).map((item) =>
          item.id === optimisticId ? { ...item, deliveryStatus: "failed" as const } : item
        ),
      }));
      return false;
    } finally {
      setSending(false);
    }
  }, [activeId, authenticated]);

  const deleteConversation = useCallback(async (id: string) => {
    setError("");
    try {
      const response = await fetch(`/api/conversations/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Unable to delete this conversation.");
      const remaining = conversations.filter((item) => item.id !== id);
      setConversations(remaining);
      if (activeId === id) setActiveId(remaining[0]?.id ?? "");
      setMessagesByConversation((current) => {
        const next = { ...current };
        delete next[id];
        return next;
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to delete conversation.");
    }
  }, [activeId, conversations]);

  return { conversations, activeId, setActiveId, active, messages, authenticated, loading, sending, error, startConversation, sendMessage, deleteConversation, refresh };
}
