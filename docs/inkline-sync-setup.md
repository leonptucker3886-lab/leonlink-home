# Inkline Sync setup (Supabase)

Inkline 6.2 adds optional sync between devices. It uses the same Supabase
project as the LeonLink account:
`https://cjtutkvhyzjsgclqvylg.supabase.co` with the public publishable key.
The key is already set in `js/inkline-sync-config.js`. Users sign in with the
email of their LeonLink account and get a one-time magic link.

The steps below are kept for reference and for new projects. On the existing
project, only the SQL script and the Redirect URL entry are needed.

## 1. Create the project

1. Sign in at https://supabase.com/dashboard.
2. Create a new project. Pick a region near you and save the database password.
3. Wait until the project status is ready.

## 2. Create the table

Open **SQL Editor**, paste this script, and press **Run**:

```sql
create table if not exists public.inkline_docs (
  user_id uuid not null references auth.users(id) on delete cascade,
  doc_id text not null,
  updated bigint not null,
  enc boolean not null default false,
  iv text,
  data text not null default '',
  deleted boolean not null default false,
  primary key (user_id, doc_id)
);
alter table public.inkline_docs enable row level security;
drop policy if exists "Inkline own documents" on public.inkline_docs;
create policy "Inkline own documents" on public.inkline_docs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.inkline_docs to authenticated;
notify pgrst, 'reload schema';
```

Row level security keeps each user's rows private. The browser can read and
write only rows where `user_id` matches the signed-in user.

## 3. Allow the return link

In **Authentication → URL Configuration → Redirect URLs**, add:

- `https://www.leonlink.net/inkline.html`

This lets the email sign-in link return to Inkline. For local tests add your
local URL too.

## 4. Put the keys in the app

In **Project Settings → API**, copy:

- **Project URL** (like `https://abcdefgh.supabase.co`)
- **anon public** key (the public client key, safe to ship in a static site)

Bake them into `js/inkline-sync-config.js`:

```js
window.INKLINE_SYNC_CONFIG={url:'https://YOUR-PROJECT.supabase.co',anonKey:'YOUR-ANON-PUBLIC-KEY'};
```

Or leave that file empty and enter the same two values in Inkline under
**File → Sync documents… → Server settings** on each device.

Do not put the `service_role` key in any file. Inkline never needs it.

## 5. Use it

1. Open Inkline, choose **File → Sync documents…**.
2. Enter your email. Inkline sends a one-time sign-in link.
3. Open the link on the same device. Inkline signs in and syncs.
4. Optional: set a sync passphrase. Devices lock documents with AES-GCM before
   upload. The passphrase stays on the device and is never sent. If you forget
   it, locked documents cannot be opened.

## How conflicts are resolved

Each document has an `updated` time. On sync, the newer copy wins per
document. Deleted documents send a tombstone so the delete spreads to other
devices. Version history and page theme stay local to each device.
