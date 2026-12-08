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
