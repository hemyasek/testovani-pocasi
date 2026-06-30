function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify(body));
}

export default function handler(request, response) {
  if (request.method !== "GET") {
    sendJson(response, 405, { ok: false, message: "Method not allowed" });
    return;
  }

  sendJson(response, 200, {
    ok: true,
    recaptchaSiteKey: process.env.RECAPTCHA_SITE_KEY || "",
  });
}
