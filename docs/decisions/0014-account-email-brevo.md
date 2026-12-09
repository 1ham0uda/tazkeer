# 0014 — Account email through Brevo

- Status: Approved by the project owner (9 December 2026: "استخدم بريفو لموضوع الايميلات", sender to be a no-reply address). The privacy wording still needs the privacy review listed in AGENTS.md §5. Brevo's current terms and data-processing agreement have not been reviewed by a rights/legal reviewer.
- Date: 2026-12-09

## Context

Accounts had no way to recover a forgotten password and no proof that an address belongs to its owner. Email was deferred until the owner chose a service. AGENTS.md §5 rules out third-party services as default dependencies unless the owner approves one; the owner chose Brevo (Sendinblue SAS, France).

## Decision

- Transactional account email only, sent from the server through Brevo's HTTP API (`POST https://api.brevo.com/v3/smtp/email`). No SDK dependency. No marketing email, no contact lists.
- Sender: `no-reply@tazkeer.app` (override `TAZKEER_MAIL_FROM`), name "Tazkeer تذكير". The domain `tazkeer.app` is authenticated in Brevo with its DKIM/DMARC DNS records.
- Secrets: `BREVO_API_KEY` lives only in the server secret file (`secrets/web.env`). Without it nothing is sent; outside production the message is printed to the server log instead so the flows can be tried locally.
- Links are built from `TAZKEER_PUBLIC_URL` (default `https://tazkeer.app`), never from the request's Host header.
- Two emails, Arabic or English following the page the request came from:
  - **Confirm email**: sent on sign-up and on request from the account page. Valid 48 hours. Accounts work before confirmation; the account page shows a notice until it is done.
  - **Reset password**: from "Forgot your password?" on the sign-in page. Valid 1 hour, one use. Setting the new password ends every session, confirms the address, and signs in on that browser.
- Tokens: 32 random bytes; only the SHA-256 hash is stored (`email_tokens`, migration `006_email`) with the purpose, the address it was sent to, and the expiry. A new link replaces the previous one of the same kind; a link is deleted when used and expired ones are swept. A token works only while the account still has the address it was sent to.
- The token travels after `#` in the link (`/account/reset#token=…`), so it is never in a page request, server log or referrer; the page removes it from the address bar at once.
- "Forgot password" answers the same for known and unknown addresses and sends after answering, so neither the reply nor its timing reveals accounts. Rate limits: 3 an hour per address and 10 per IP; 3 confirmation emails an hour per account.
- Brevo receives the recipient address and the message only — no name beyond the greeting, no reading or worship records.
- Plain text only. A test on 9 December 2026 showed Brevo rewrites links in the HTML part through its click-tracking domain (`*.sendibt3.com`), which would pass the one-time token through Brevo. In a text-only message the link was left unchanged. Brevo still logs "sent", "delivered" and "opened" events for each message in the account; that tracking is an account-wide setting shared with other projects on the same Brevo account, so it was not changed.
- DNS (Spaceship, added 9 December 2026): `brevo-code` TXT on `@`, CNAMEs `brevo1._domainkey` and `brevo2._domainkey` to Brevo's DKIM hosts, and `_dmarc` TXT `v=DMARC1; p=none; rua=mailto:rua@dmarc.brevo.com`. Domain shows "Authenticated" in Brevo.
- API key `tazkeer-web-mail`: restricted to transactional email. It expires on 9 December 2027, or after 90 days without use; renew it before then.

## Consequences

- If Tazkeer moves to its own Brevo account, open tracking can be turned off there and an HTML layout reconsidered.
- The privacy page names Brevo and what it receives.
- Reminder emails and replying to email-only contact messages from the admin page can use the same sender later; each needs its own decision.
- If Brevo is unavailable, sign-up still works and the confirmation email can be requested again; password reset waits until sending works.
