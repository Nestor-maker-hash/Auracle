alter table public.conversation_messages add column if not exists action_payload jsonb not null default '{}'::jsonb;
comment on column public.conversation_messages.action_payload is 'Persistent structured actions attached to an assistant reply; only rendered in the owning private conversation.';
