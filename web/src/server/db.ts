import "server-only";
import { Pool, type PoolClient } from "pg";

/**
 * Account database (ADR 0007). Separate from the content database.
 * DATABASE_URL is provided by the server environment, never committed.
 */
let pool: Pool | null = null;
let migrated: Promise<void> | null = null;

const MIGRATIONS: { id: string; sql: string }[] = [
  {
    id: "001_accounts",
    sql: `
      create table users (
        id uuid primary key default gen_random_uuid(),
        email text not null unique check (email = lower(email) and length(email) <= 254),
        display_name text not null check (length(display_name) between 1 and 80),
        password_hash text not null,
        created_at timestamptz not null default now(),
        last_login_at timestamptz
      );
      create table sessions (
        token_hash bytea primary key,
        user_id uuid not null references users(id) on delete cascade,
        created_at timestamptz not null default now(),
        expires_at timestamptz not null
      );
      create index sessions_user_idx on sessions(user_id);
      create table quran_bookmarks (
        user_id uuid not null references users(id) on delete cascade,
        surah smallint not null check (surah between 1 and 114),
        ayah smallint not null check (ayah between 1 and 286),
        page smallint not null check (page between 1 and 604),
        created_at timestamptz not null default now(),
        primary key (user_id, surah, ayah)
      );
      create table reading_positions (
        user_id uuid primary key references users(id) on delete cascade,
        surah smallint not null check (surah between 1 and 114),
        ayah smallint not null check (ayah between 1 and 286),
        page smallint not null check (page between 1 and 604),
        updated_at timestamptz not null default now()
      );
    `,
  },
  {
    // ADR 0008: written only when the user turns on tracker sync.
    id: "002_tracker",
    sql: `
      create table tracker_entries (
        user_id uuid not null references users(id) on delete cascade,
        kind text not null check (kind in ('prayer', 'adhkar', 'quran_page', 'khatma', 'hadith')),
        ref text not null check (length(ref) between 1 and 80),
        period text not null check (length(period) <= 10),
        done_on date not null,
        updated_at timestamptz not null default now(),
        primary key (user_id, kind, ref, period)
      );
    `,
  },
  {
    // Small per-user documents that follow the account (ADR 0010): daily
    // counter state ("counts:YYYY-MM-DD") and the tasbih list ("tasbih").
    id: "003_user_state",
    sql: `
      create table user_state (
        user_id uuid not null references users(id) on delete cascade,
        name text not null check (name ~ '^(counts:[0-9]{4}-[0-9]{2}-[0-9]{2}|tasbih)$'),
        data jsonb not null,
        updated_at timestamptz not null,
        primary key (user_id, name)
      );
    `,
  },
  {
    // Fasting in the tracker, and the qada count document (owner request, 8 December 2026).
    id: "004_fasting",
    sql: `
      alter table tracker_entries drop constraint tracker_entries_kind_check;
      alter table tracker_entries add constraint tracker_entries_kind_check
        check (kind in ('prayer', 'adhkar', 'quran_page', 'khatma', 'hadith', 'fast'));
      alter table user_state drop constraint user_state_name_check;
      alter table user_state add constraint user_state_name_check
        check (name ~ '^(counts:[0-9]{4}-[0-9]{2}-[0-9]{2}|tasbih|fasting)$');
    `,
  },
  {
    // Contact form and support tickets (ADR 0013). No IP address or user agent is stored.
    id: "005_contact",
    sql: `
      create table contact_messages (
        id uuid primary key default gen_random_uuid(),
        user_id uuid references users(id) on delete cascade,
        kind text not null check (kind in ('content', 'bug', 'suggestion', 'question', 'other')),
        email text check (email is null or (email = lower(email) and length(email) <= 254)),
        name text check (name is null or length(name) between 1 and 80),
        body text not null check (length(body) between 1 and 5000),
        page text check (page is null or length(page) <= 300),
        locale text not null check (locale in ('ar', 'en')),
        status text not null default 'new' check (status in ('new', 'open', 'closed')),
        user_unread boolean not null default false,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now(),
        closed_at timestamptz
      );
      create index contact_messages_status_idx on contact_messages(status, updated_at desc);
      create index contact_messages_user_idx on contact_messages(user_id);
      create table contact_replies (
        id uuid primary key default gen_random_uuid(),
        message_id uuid not null references contact_messages(id) on delete cascade,
        author text not null check (author in ('team', 'user')),
        body text not null check (length(body) between 1 and 5000),
        created_at timestamptz not null default now()
      );
      create index contact_replies_message_idx on contact_replies(message_id, created_at);
    `,
  },
  {
    // Email verification and password reset (ADR 0014). Only a SHA-256 hash of each link token is stored.
    id: "006_email",
    sql: `
      alter table users add column email_verified_at timestamptz;
      create table email_tokens (
        token_hash bytea primary key,
        user_id uuid not null references users(id) on delete cascade,
        purpose text not null check (purpose in ('verify', 'reset')),
        email text not null,
        created_at timestamptz not null default now(),
        expires_at timestamptz not null
      );
      create index email_tokens_user_idx on email_tokens(user_id, purpose);
    `,
  },
  {
    // Everything that was kept only in the browser now follows the account (ADR 0015):
    // prayer location and choices, display and player settings, and listening time.
    id: "007_account_everything",
    sql: `
      alter table user_state drop constraint user_state_name_check;
      alter table user_state add constraint user_state_name_check
        check (name ~ '^(counts:[0-9]{4}-[0-9]{2}-[0-9]{2}|tasbih|fasting|prayer|settings)$');
      create table listening_time (
        user_id uuid not null references users(id) on delete cascade,
        day date not null,
        reciter text not null check (reciter ~ '^[a-z0-9-]{1,40}$'),
        surah smallint not null check (surah between 1 and 114),
        seconds integer not null check (seconds >= 0),
        primary key (user_id, day, reciter, surah)
      );
    `,
  },
  {
    // Reminder emails (ADR 0017): on by default, turned off from the account or
    // the link in each email. Only the kind, a short reference and the time are logged.
    id: "008_reminders",
    sql: `
      alter table users add column locale text not null default 'ar' check (locale in ('ar', 'en'));
      alter table users add column reminder_emails boolean not null default true;
      alter table users add column reminder_token text unique check (reminder_token is null or length(reminder_token) between 20 and 100);
      create table reminder_log (
        user_id uuid not null references users(id) on delete cascade,
        kind text not null check (kind in ('khatma_missed', 'prayer_gap')),
        ref text not null check (length(ref) <= 40),
        sent_on date not null,
        sent_at timestamptz not null default now(),
        primary key (user_id, kind, ref)
      );
    `,
  },
  {
    // Usage counters for the admin dashboard (ADR 0025): hourly aggregates only,
    // never an IP address, a user agent or anything that identifies a visitor.
    id: "009_telemetry",
    sql: `
      create table page_views (
        bucket timestamptz not null,
        path text not null,
        locale text not null check (locale in ('ar', 'en')),
        views integer not null check (views > 0),
        primary key (bucket, path, locale)
      );
      create index page_views_bucket_idx on page_views (bucket desc);
      create table page_views_daily (
        day date not null,
        path text not null,
        locale text not null,
        views integer not null check (views > 0),
        primary key (day, path, locale)
      );
      create table api_stats (
        bucket timestamptz not null,
        route text not null,
        status smallint not null,
        calls integer not null check (calls > 0),
        total_ms integer not null check (total_ms >= 0),
        primary key (bucket, route, status)
      );
      create index api_stats_bucket_idx on api_stats (bucket desc);
      create table error_events (
        day date not null,
        path text not null,
        kind text not null check (kind in ('server', 'client')),
        message text not null,
        count integer not null check (count > 0),
        first_at timestamptz not null default now(),
        last_at timestamptz not null default now(),
        primary key (day, path, kind, message)
      );
    `,
  },
  {
    // Controls for the admin dashboard: the feature switches, the maintenance
    // gate and the record of who changed what (owner instruction «كمل»).
    id: "010_controls",
    sql: `
      alter table users add column disabled_at timestamptz;
      create table site_flags (
        flag text primary key check (flag in (
          'maintenance', 'prayer', 'qibla', 'quran', 'listen', 'adhkar',
          'hadith', 'names', 'tasbih', 'tracker', 'search', 'reminders'
        )),
        value boolean not null,
        updated_at timestamptz not null default now(),
        updated_by uuid references users(id) on delete set null
      );
      create table audit_log (
        id uuid primary key default gen_random_uuid(),
        at timestamptz not null default now(),
        actor uuid references users(id) on delete set null,
        action text not null check (length(action) between 1 and 40),
        target text check (target is null or length(target) <= 100),
        detail text check (detail is null or length(detail) <= 200)
      );
      create index audit_log_at_idx on audit_log (at desc);
    `,
  },
  {
    // Owner tools (ADR 0026): settings and the announcement, open problems
    // already e-mailed, and app visits counted apart from the website's.
    id: "011_owner_tools",
    sql: `
      create table admin_settings (
        key text primary key check (key in ('alerts', 'weekly', 'announcement')),
        value jsonb not null,
        updated_at timestamptz not null default now(),
        updated_by uuid references users(id) on delete set null
      );
      create table admin_notices (
        key text primary key check (length(key) <= 60),
        opened_at timestamptz not null default now(),
        notified_at timestamptz not null default now()
      );
      alter table page_views add column client text not null default 'web' check (client in ('web', 'app'));
      alter table page_views drop constraint page_views_pkey;
      alter table page_views add primary key (bucket, path, locale, client);
      alter table page_views_daily add column client text not null default 'web' check (client in ('web', 'app'));
      alter table page_views_daily drop constraint page_views_daily_pkey;
      alter table page_views_daily add primary key (day, path, locale, client);
    `,
  },
];

function getPool(): Pool {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  pool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
  return pool;
}

async function migrate(): Promise<void> {
  const client = await getPool().connect();
  try {
    await client.query("select pg_advisory_lock(727001)");
    await client.query("create table if not exists schema_migrations (id text primary key, applied_at timestamptz not null default now())");
    const done = new Set((await client.query<{ id: string }>("select id from schema_migrations")).rows.map((r) => r.id));
    for (const m of MIGRATIONS) {
      if (done.has(m.id)) continue;
      await client.query("begin");
      await client.query(m.sql);
      await client.query("insert into schema_migrations (id) values ($1)", [m.id]);
      await client.query("commit");
    }
  } catch (err) {
    await client.query("rollback").catch(() => {});
    throw err;
  } finally {
    await client.query("select pg_advisory_unlock(727001)").catch(() => {});
    client.release();
  }
}

export async function db(): Promise<Pool> {
  migrated ??= migrate().catch((err) => {
    migrated = null;
    throw err;
  });
  await migrated;
  return getPool();
}

export async function withTransaction<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const client = await (await db()).connect();
  try {
    await client.query("begin");
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (err) {
    await client.query("rollback").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}
