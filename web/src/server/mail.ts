import "server-only";

/**
 * Sends one transactional email through Brevo's HTTP API (ADR 0014).
 * Only the recipient address and the message itself leave the server.
 * Without BREVO_API_KEY nothing is sent; outside production the message is
 * printed to the server log instead, so the flows can be tried locally.
 *
 * Brevo keeps a copy of every message and routes HTML links through its
 * click-tracking domain (checked 9 December 2026), so it can see account links;
 * they are single-use and short-lived for that reason (ADR 0014).
 */
export type Mail = { to: string; subject: string; text: string; html: string; headers?: Record<string, string> };

const ENDPOINT = "https://api.brevo.com/v3/smtp/email";

export function mailConfig(env: Record<string, string | undefined> = process.env) {
  return {
    key: env.BREVO_API_KEY?.trim() || "",
    from: env.TAZKEER_MAIL_FROM?.trim() || "no-reply@tazkeer.app",
    fromName: env.TAZKEER_MAIL_FROM_NAME?.trim() || "Tazkeer تذكير",
  };
}

/** The address used in links, never taken from the request (a forged Host header must not change it). */
export function publicUrl(env: Record<string, string | undefined> = process.env): string {
  return (env.TAZKEER_PUBLIC_URL?.trim() || "https://tazkeer.app").replace(/\/+$/, "");
}

export async function sendMail(mail: Mail): Promise<boolean> {
  const { key, from, fromName } = mailConfig();
  if (!key) {
    if (process.env.NODE_ENV !== "production") console.info(`[mail not sent: no BREVO_API_KEY] to=${mail.to} subject=${mail.subject}\n${mail.text}`);
    else console.error("mail not sent: BREVO_API_KEY is not set");
    return false;
  }
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { email: from, name: fromName },
        to: [{ email: mail.to }],
        subject: mail.subject,
        textContent: mail.text,
        htmlContent: mail.html,
        ...(mail.headers ? { headers: mail.headers } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error("mail not sent: brevo status", res.status);
    return res.ok;
  } catch (err) {
    console.error("mail not sent:", (err as Error).name);
    return false;
  }
}
