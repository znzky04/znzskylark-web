# Supabase Setup

## Completed Locally

- `.env.local` contains the project URL and publishable key and is ignored by Git.
- `schema.sql` defines cloud notes, cloud image metadata, a private Storage bucket and Row Level Security policies.
- The site has a private author-login route at `/notes/author`.

## Required Dashboard Steps

1. Open Supabase Dashboard > SQL Editor > New query.
2. Copy all content from `schema.sql`, paste it and click Run once.
3. Open Authentication > Users > Add user > Create new user.
4. Enter the personal email and a strong unique password. Enable automatic confirmation if the dialog offers it.
5. In Authentication configuration, disable `Allow new users to sign up` after the author account exists.
6. Do not share the created password, database password, Secret Key or service-role key.

## Publishing Model

The site does not expose a draft/published switch. Unsaved text stays only in the editor; every saved note is synchronized as a publicly readable article.
