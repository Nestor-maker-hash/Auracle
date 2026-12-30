"use client";

import { useState, type FormEvent } from "react";

type Props = { recipientPersonId: string; displayName: string; buttonLabel?: string };

export default function PublicProfileMessageButton({ recipientPersonId, displayName, buttonLabel = "Message me" }: Props) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/message-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientPersonId, message: message.trim() }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Unable to send your message request.");
      setSent(true);
      setOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to send your message request.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="public-profile-message" id="seller-contact">
      {sent ? (
        <p className="public-profile-message-success" role="status">Message request sent. {displayName} can accept it from their Inbox.</p>
      ) : (
        <>
          {!open && <button type="button" className="public-profile-message-trigger" onClick={() => { setOpen(true); setError(""); }}>{buttonLabel}</button>}
          {open && (
            <form className="public-profile-message-form" onSubmit={submit}>
              <label htmlFor="public-profile-message-text">Send a message request to {displayName}</label>
              <textarea id="public-profile-message-text" value={message} onChange={(event) => setMessage(event.target.value)} rows={4} maxLength={4000} placeholder="Introduce yourself and explain why you would like to connect." required />
              <p className="public-profile-message-note">They will receive this as a request. A private chat opens only if they accept.</p>
              {error && <p className="public-profile-message-error" role="alert">{error}</p>}
              <div className="public-profile-message-actions">
                <button className="public-profile-message-submit" type="submit" disabled={sending || !message.trim()}>{sending ? "Sending…" : "Send message request"}</button>
                <button className="public-profile-message-cancel" type="button" onClick={() => { setOpen(false); setError(""); }}>Cancel</button>
              </div>
            </form>
          )}
        </>
      )}
      {!sent && !open && error && <p className="public-profile-message-error" role="alert">{error}</p>}
    </div>
  );
}
