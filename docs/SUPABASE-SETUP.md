# Supabase setup — AURACLE

This guide connects the repository's authentication and conversation foundation to a Supabase project.

## 1. Create or select the Supabase project

Create a Supabase project from the Dashboard. Copy the Project URL and publishable key from the project's Connect dialog. The repository does not contain a project URL, publishable key, database password, or service-role key.

## 2. Configure local environment

Copy .env.example to .env.local and set:

- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
- NEXT_PUBLIC_SITE_URL (http://localhost:3000 for local development)

The publishable key is intended for browser use. Never add a service-role or secret key to a NEXT_PUBLIC_ variable or commit any secret to Git.

## 3. Install the pinned dependencies

Run npm install from the repository root. Commit the generated package-lock.json so CI and local installs use a reproducible dependency tree. The CI workflow can then be changed from npm install to npm ci.

## 4. Generate the first migration

Install and authenticate the Supabase CLI, link the project, and initialise Supabase configuration if the repository does not already have it. Use the CLI help for the installed CLI version because the current CLI major version changed some commands.

Create the migration using the CLI command:

supabase migration new create_person_identity_and_conversations

Copy the reviewed SQL from docs/IDENTITY-CONVERSATION-DATA-MODEL.md into the generated migration file. Do not create a hand-named migration file or apply this schema to production without first reviewing the SQL and confirming the target project.

Apply the migration to a development project first. If the local Supabase CLI cannot run on the development device, use a supported workstation or CI environment to generate and validate the migration. The SQL Editor can be used for a deliberate manual test, but that does not replace migration history.

## 5. Configure Auth

In Supabase Authentication settings:

- Enable email/password sign-in.
- Set the Site URL to the deployed application URL.
- Add the local and deployed callback URLs, ending in /auth/callback, to the redirect allow list.
- Configure the confirmation email link to use the application callback URL if required by the selected email template.

## 6. Verify before using real accounts

Use two separate test accounts. Confirm each signup creates exactly one people row and one person_accounts mapping. Then test that account A cannot list, read, create, update, or delete account B's conversations or messages, including when account A submits account B's UUID.

Also verify that authenticated clients cannot insert or modify people/person_accounts rows, and cannot insert assistant-role messages. Run Supabase security advisors after applying the migration.

## Current limitations

- The repository contains the auth and conversation API foundation, but no Supabase project has been linked or modified by this work.
- The SQL is a design draft, not an applied migration.
- The chat interface still saves to localStorage; switching the interface to the persistent API is a separate integration step.
- No AI provider is configured. Authentication does not mean the AI assistant is live.
