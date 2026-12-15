import "server-only";
import { statfs } from "node:fs/promises";
import os from "node:os";
import { db } from "./db";

/** What the server is using right now, for the admin overview (ADR 0025). Bytes, and CPU as a share of one core. */
export type Resources = {
  uptimeSec: number;
  app: { cpu: number; memory: number; memoryLimit: number | null };
  host: { load: number; cores: number; memoryUsed: number; memoryTotal: number };
  /** As `df` counts it: `full` is the share of what ordinary programs may use. */
  disk: { used: number; total: number; full: number } | null;
  database: number | null;
};

let last = { at: process.hrtime.bigint(), cpu: process.cpuUsage() };
let cpuShare = 0;

/** CPU time used since the previous reading, at most once a second so quick polls do not distort it. */
function cpu(): number {
  const at = process.hrtime.bigint();
  const us = Number(at - last.at) / 1000;
  if (us < 1_000_000) return cpuShare;
  const used = process.cpuUsage(last.cpu);
  cpuShare = (used.user + used.system) / us;
  last = { at, cpu: process.cpuUsage() };
  return cpuShare;
}

export async function resources(): Promise<Resources> {
  const limit = process.constrainedMemory();
  const total = os.totalmem();
  const [disk, size] = await Promise.all([
    statfs(process.cwd()).then(
      (s) => ({ used: (s.blocks - s.bfree) * s.bsize, total: s.blocks * s.bsize, full: (s.blocks - s.bfree) / Math.max(1, s.blocks - s.bfree + s.bavail) }),
      () => null,
    ),
    db()
      .then((p) => p.query<{ n: string }>("select pg_database_size(current_database()) as n"))
      .then((r) => Number(r.rows[0]?.n ?? 0), () => null),
  ]);
  return {
    uptimeSec: Math.round(process.uptime()),
    app: { cpu: cpu(), memory: process.memoryUsage().rss, memoryLimit: limit > 0 && limit < total ? limit : null },
    host: { load: os.loadavg()[0] ?? 0, cores: os.cpus().length, memoryUsed: total - os.freemem(), memoryTotal: total },
    disk,
    database: size,
  };
}
