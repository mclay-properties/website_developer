/* Aspen Square — contact form relay (Cloudflare Pages Function, served at /api/inquiry).
 *
 * Cloudflare twin of api/inquiry.js (the Vercel Function): same request, same responses,
 * same email, so js/main.js works unchanged on either host. Keep the two in step until the
 * site has moved, then delete the one that is no longer used.
 *
 * The "Send Inquiry" form POSTs JSON here and this function emails it to the leasing inbox
 * through Resend (https://resend.com). No dependencies.
 *
 * Variables (Cloudflare → the Pages project → Settings → Variables and Secrets):
 *   RESEND_API_KEY  required  Resend API key. Add it as a Secret; never commit it.
 *   INQUIRY_TO      required  Inbox that receives inquiries. Comma-separate to send to several.
 *   INQUIRY_FROM    optional  Sender, e.g. "Aspen Square Website <website@mclayproperties.com>".
 *                             Needs the domain verified in Resend. Until then, leave it unset to
 *                             use Resend's shared test sender.
 *
 * Until RESEND_API_KEY and INQUIRY_TO exist the function answers 503 "not_configured" and the
 * page falls back to opening the visitor's email app.
 */

const RESEND_URL = "https://api.resend.com/emails";
const DEFAULT_FROM = "Aspen Square Website <onboarding@resend.dev>";
const SEND_TIMEOUT_MS = 8000;

const MAX = { name: 100, phone: 40, email: 254, message: 4000 };
const EMAIL_RE = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

/* Best-effort flood guard: at most RATE_MAX sends per visitor per window. It lives in one
   worker instance's memory, so it resets when the instance recycles and is not shared between
   instances. It stops a simple script hammering the form; it is not a hard quota. */
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
const hits = new Map();

function rateLimited(ip, now) {
  if (hits.size > 5000) { hits.clear(); }
  const recent = (hits.get(ip) || []).filter(function (t) { return now - t < RATE_WINDOW_MS; });
  if (recent.length >= RATE_MAX) { hits.set(ip, recent); return true; }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}

/* Trim a field to a string of at most `max` characters. */
function field(value, max) {
  if (typeof value !== "string") { return ""; }
  return value.trim().slice(0, max);
}

/* Collapse line breaks so a value is safe in a subject line or header. */
function oneLine(value) {
  return value.replace(/[\r\n\t]+/g, " ").replace(/\s{2,}/g, " ").trim();
}

function json(status, body, extraHeaders) {
  const headers = Object.assign(
    { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    extraHeaders || {}
  );
  return new Response(JSON.stringify(body), { status: status, headers: headers });
}

export async function onRequestPost(context) {
  const request = context.request;
  const env = context.env || {};

  const apiKey = env.RESEND_API_KEY;
  const to = (env.INQUIRY_TO || "")
    .split(",")
    .map(function (s) { return s.trim(); })
    .filter(Boolean);
  if (!apiKey || !to.length) {
    return json(503, { ok: false, error: "not_configured" });
  }

  let body = null;
  try { body = await request.json(); } catch (e) { body = null; }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json(400, { ok: false, error: "bad_request" });
  }

  /* Hidden field real visitors never see. A bot that fills it gets a normal-looking
     success so it has no reason to adapt, and nothing is sent. */
  if (field(body.trap, 200)) {
    return json(200, { ok: true });
  }

  const name = oneLine(field(body.name, MAX.name));
  const phone = oneLine(field(body.phone, MAX.phone));
  const email = oneLine(field(body.email, MAX.email));
  const message = field(body.message, MAX.message);

  if (!name || !phone) {
    return json(422, { ok: false, error: "missing_fields" });
  }
  if (email && !EMAIL_RE.test(email)) {
    return json(422, { ok: false, error: "bad_email" });
  }

  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (rateLimited(ip, Date.now())) {
    return json(429, { ok: false, error: "rate_limited" });
  }

  const text =
    "New inquiry from the Aspen Square website\n\n" +
    "Name:  " + name + "\n" +
    "Phone: " + phone + "\n" +
    "Email: " + (email || "(not provided)") + "\n\n" +
    "Message:\n" +
    (message || "I'd like to schedule a tour of Aspen Square.") + "\n\n" +
    "--\n" +
    (email
      ? "Reply to this email to answer " + name + " directly."
      : "No email address was given, so please follow up by phone.");

  const payload = {
    from: env.INQUIRY_FROM || DEFAULT_FROM,
    to: to,
    subject: "Aspen Square inquiry from " + name,
    text: text
  };
  if (email) { payload.reply_to = email; }

  try {
    const r = await fetch(RESEND_URL, {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS)
    });
    if (!r.ok) {
      const detail = await r.text().catch(function () { return ""; });
      /* Visible in the Pages project's function logs. Holds Resend's reason, never the
         visitor's details. */
      console.error("inquiry: Resend rejected the send", r.status, detail.slice(0, 500));
      return json(502, { ok: false, error: "send_failed" });
    }
  } catch (err) {
    console.error("inquiry: could not reach Resend", err && err.name, err && err.message);
    return json(502, { ok: false, error: "send_failed" });
  }

  return json(200, { ok: true });
}

/* Any method other than POST. */
export function onRequest() {
  return json(405, { ok: false, error: "method_not_allowed" }, { "Allow": "POST" });
}
