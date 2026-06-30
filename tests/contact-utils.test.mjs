import test from "node:test";
import assert from "node:assert/strict";

import {
  buildContactEmail,
  isRecaptchaAccepted,
  shouldSilentlyAcceptHoneypot,
  validateContactSubmission,
} from "../src/contact-utils.mjs";

test("validateContactSubmission accepts and trims a valid message", () => {
  const result = validateContactSubmission({
    name: "  Hemy  ",
    email: " hemy@example.com ",
    message: "  Ahoj, bude dnes prset?  ",
    recaptchaToken: "token-123",
  });

  assert.equal(result.ok, true);
  assert.deepEqual(result.value, {
    name: "Hemy",
    email: "hemy@example.com",
    message: "Ahoj, bude dnes prset?",
    recaptchaToken: "token-123",
  });
});

test("validateContactSubmission rejects invalid email and unsafe message sizes", () => {
  assert.equal(validateContactSubmission({
    name: "H",
    email: "ne-email",
    message: "kratke",
    recaptchaToken: "token-123",
  }).ok, false);

  assert.equal(validateContactSubmission({
    name: "Hemy",
    email: "hemy@example.com",
    message: "x".repeat(2201),
    recaptchaToken: "token-123",
  }).ok, false);
});

test("shouldSilentlyAcceptHoneypot detects bot-filled hidden fields", () => {
  assert.equal(shouldSilentlyAcceptHoneypot({ website: "" }), false);
  assert.equal(shouldSilentlyAcceptHoneypot({ website: "https://spam.example" }), true);
});

test("isRecaptchaAccepted requires success, matching action, and enough score", () => {
  assert.equal(isRecaptchaAccepted({ success: true, action: "contact_submit", score: 0.8 }), true);
  assert.equal(isRecaptchaAccepted({ success: true, action: "login", score: 0.8 }), false);
  assert.equal(isRecaptchaAccepted({ success: true, action: "contact_submit", score: 0.2 }), false);
  assert.equal(isRecaptchaAccepted({ success: false, action: "contact_submit", score: 0.9 }), false);
});

test("buildContactEmail keeps user content in plain text and uses reply-to", () => {
  const email = buildContactEmail({
    fromEmail: "HEMYHO POCASI <noreply@example.com>",
    targetEmail: "kubanovakpolicna@seznam.cz",
    submission: {
      name: "Hemy",
      email: "hemy@example.com",
      message: "<script>alert(1)</script>",
    },
  });

  assert.equal(email.from, "HEMYHO POCASI <noreply@example.com>");
  assert.deepEqual(email.to, ["kubanovakpolicna@seznam.cz"]);
  assert.equal(email.reply_to, "hemy@example.com");
  assert.match(email.subject, /Hemy/);
  assert.match(email.text, /<script>alert\(1\)<\/script>/);
  assert.equal(Object.hasOwn(email, "html"), false);
});
