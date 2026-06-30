import {
  buildContactEmail,
  isRecaptchaAccepted,
  shouldSilentlyAcceptHoneypot,
  validateContactSubmission,
} from "../src/contact-utils.mjs";

const CONTACT_TO_EMAIL = "kubanovakpolicna@seznam.cz";
const MAX_BODY_BYTES = 12_000;

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify(body));
}

async function readJsonBody(request) {
  const chunks = [];
  let size = 0;

  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      const error = new Error("Payload too large");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}

function getRemoteIp(request) {
  const forwardedFor = request.headers["x-forwarded-for"];
  if (typeof forwardedFor !== "string") return "";
  return forwardedFor.split(",")[0]?.trim() || "";
}

async function verifyRecaptcha(token, request) {
  const params = new URLSearchParams({
    secret: process.env.RECAPTCHA_SECRET_KEY,
    response: token,
  });
  const remoteIp = getRemoteIp(request);
  if (remoteIp) params.set("remoteip", remoteIp);

  const result = await fetch("https://www.google.com/recaptcha/api/siteverify", {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
    },
    body: params,
  });

  if (!result.ok) {
    throw new Error(`reCAPTCHA verification failed: ${result.status}`);
  }

  return result.json();
}

async function sendEmail(submission) {
  const fromEmail = process.env.RESEND_FROM_EMAIL || "HEMYHO POCASI <onboarding@resend.dev>";
  const targetEmail = process.env.CONTACT_TO_EMAIL || CONTACT_TO_EMAIL;
  const email = buildContactEmail({ fromEmail, targetEmail, submission });

  const result = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(email),
  });

  if (!result.ok) {
    const detail = await result.text();
    throw new Error(`Resend failed: ${result.status} ${detail}`);
  }
}

export default async function handler(request, response) {
  if (request.method === "OPTIONS") {
    sendJson(response, 200, { ok: true });
    return;
  }

  if (request.method !== "POST") {
    sendJson(response, 405, { ok: false, message: "Method not allowed" });
    return;
  }

  if (!process.env.RECAPTCHA_SECRET_KEY || !process.env.RESEND_API_KEY) {
    sendJson(response, 500, {
      ok: false,
      message: "Kontaktní formulář zatím není nastavený.",
    });
    return;
  }

  try {
    const payload = await readJsonBody(request);

    if (shouldSilentlyAcceptHoneypot(payload)) {
      sendJson(response, 200, { ok: true });
      return;
    }

    const validation = validateContactSubmission(payload);
    if (!validation.ok) {
      sendJson(response, 400, {
        ok: false,
        message: "Zkontroluj prosím jméno, e-mail a zprávu.",
      });
      return;
    }

    const verification = await verifyRecaptcha(validation.value.recaptchaToken, request);
    const minScore = Number(process.env.RECAPTCHA_MIN_SCORE || 0.5);
    if (!isRecaptchaAccepted(verification, { minScore })) {
      sendJson(response, 403, {
        ok: false,
        message: "Ověření proti spamu neprošlo. Zkus to prosím znovu.",
      });
      return;
    }

    await sendEmail(validation.value);
    sendJson(response, 200, { ok: true });
  } catch (error) {
    console.error(error);
    sendJson(response, error.statusCode || 500, {
      ok: false,
      message: "Zprávu se nepodařilo odeslat. Zkus to prosím později.",
    });
  }
}
