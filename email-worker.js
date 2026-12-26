const INBOX = "lumenbloomcandles@gmail.com";
const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
};

function reply(status, body) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function validEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isEnquiry = url.pathname === "/api/enquiry";
    const isNewsletter = url.pathname === "/api/newsletter";

    if (!isEnquiry && !isNewsletter) return reply(404, { error: "Not found." });
    if (request.method !== "POST") {
      return reply(405, { error: "Use POST to submit this form." });
    }

    let input;
    try {
      input = await request.json();
    } catch {
      return reply(400, { error: "Please check the form and try again." });
    }

    if (isNewsletter) {
      const email = clean(input.email, 254).toLowerCase();
      if (!validEmail(email)) {
        return reply(400, { error: "Please enter a valid email address." });
      }
      if (!env.BREVO_API_KEY || !env.BREVO_LIST_ID) {
        return reply(503, { error: "Newsletter signup is not configured yet. Please try again later." });
      }

      const listId = Number(env.BREVO_LIST_ID);
      if (!Number.isSafeInteger(listId) || listId <= 0) {
        return reply(503, { error: "Newsletter list configuration is invalid." });
      }

      try {
        const response = await fetch("https://api.brevo.com/v3/contacts", {
          method: "POST",
          headers: {
            "api-key": env.BREVO_API_KEY,
            "content-type": "application/json",
            "accept": "application/json",
          },
          body: JSON.stringify({
            email,
            listIds: [listId],
            emailBlacklisted: false,
            updateEnabled: true,
          }),
        });

        if (!response.ok) {
          const details = await response.json().catch(() => ({}));
          console.error("Brevo newsletter signup failed", response.status, details.code || "unknown");
          return reply(502, { error: "We could not complete your subscription. Please try again." });
        }

        return reply(200, { ok: true });
      } catch (error) {
        console.error("Brevo request failed", error?.name || "unknown");
        return reply(502, { error: "Newsletter service is temporarily unavailable. Please try again." });
      }
    }

    if (!env.EMAIL || !env.MAIL_FROM) {
      return reply(503, { error: "Email sending is not configured yet." });
    }

    // Honeypot: quietly accept automated submissions without sending mail.
    if (clean(input.website, 200)) return reply(200, { ok: true });

    const name = clean(input.name, 100);
    const email = clean(input.email, 254);
    const phone = clean(input.phone, 30);
    const product = clean(input.product, 120);
    const message = clean(input.message, 3000);

    if (!name || !validEmail(email) || !message) {
      return reply(400, { error: "Please enter your name, a valid email address and an enquiry message." });
    }

    const text = [
      "New Lume N Bloom website enquiry",
      "",
      `Name: ${name}`,
      `Email: ${email}`,
      `Mobile: ${phone || "Not provided"}`,
      `Product or collection: ${product || "Not specified"}`,
      "",
      "Message:",
      message,
    ].join("\n");

    try {
      await env.EMAIL.send({
        to: INBOX,
        from: env.MAIL_FROM,
        replyTo: email,
        subject: `Website enquiry from ${name}`,
        text,
      });
      return reply(200, { ok: true });
    } catch (error) {
      console.error("Enquiry email failed", error?.code || error?.name || "unknown");
      return reply(502, { error: "We could not deliver the enquiry right now. Please try again or email us directly." });
    }
  },
};
