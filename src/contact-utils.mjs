const MAX_NAME_LENGTH = 80;
const MAX_EMAIL_LENGTH = 254;
const MAX_MESSAGE_LENGTH = 2200;
const MIN_MESSAGE_LENGTH = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

function cleanSingleLine(value) {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanMessage(value) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ")
    .trim();
}

export function shouldSilentlyAcceptHoneypot(payload) {
  return cleanSingleLine(payload?.website).length > 0;
}

export function validateContactSubmission(payload) {
  const value = {
    name: cleanSingleLine(payload?.name),
    email: cleanSingleLine(payload?.email).toLowerCase(),
    message: cleanMessage(payload?.message),
    recaptchaToken: cleanSingleLine(payload?.recaptchaToken),
  };

  const errors = [];
  if (value.name.length < 2 || value.name.length > MAX_NAME_LENGTH) errors.push("name");
  if (value.email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(value.email)) errors.push("email");
  if (value.message.length < MIN_MESSAGE_LENGTH || value.message.length > MAX_MESSAGE_LENGTH) errors.push("message");
  if (!value.recaptchaToken) errors.push("recaptcha");

  if (errors.length) {
    return { ok: false, errors };
  }

  return { ok: true, value };
}

export function isRecaptchaAccepted(verification, options = {}) {
  const expectedAction = options.expectedAction ?? "contact_submit";
  const minScore = options.minScore ?? 0.5;
  const score = Number(verification?.score);

  return Boolean(
    verification?.success === true
      && verification?.action === expectedAction
      && Number.isFinite(score)
      && score >= minScore
  );
}

export function buildContactEmail({ fromEmail, targetEmail, submission }) {
  const subjectName = cleanSingleLine(submission.name).slice(0, MAX_NAME_LENGTH);

  return {
    from: fromEmail,
    to: [targetEmail],
    reply_to: submission.email,
    subject: `Nova zprava z HEMYHO POCASI od ${subjectName}`,
    text: [
      "Nova zprava z kontaktniho formulare HEMYHO POCASI",
      "",
      `Jmeno: ${submission.name}`,
      `E-mail: ${submission.email}`,
      "",
      "Zprava:",
      submission.message,
    ].join("\n"),
  };
}
