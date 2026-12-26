const INBOX = "lumenbloomcandles@gmail.com";
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };

function reply(status, body) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== "/api/enquiry") return reply(404, { error: "Not found." });
    if (request.method !== "POST") return reply(405, { error: "Use POST to send an enquiry." });
    if (!env.EMAIL || !env.MAIL_FROM) return reply(503, { error: "Email sending is not configured yet." });

    let input;
    try { input = await request.json(); } catch { return reply(400, { error: "Please check the enquiry form and try again." }); }
    if (clean(input.website, 200)) return reply(200, { ok: true });

    const name = clean(input.name, 100);
    const email = clean(input.email, 254);
    const phone = clean(input.phone, 30);
    const product = clean(input.product, 120);
    const message = clean(input.message, 3000);
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) {
      return reply(400, { error: "Please enter your name, a valid email address and an enquiry message." });
    }

    const text = [
      "New Lume N Bloom website enquiry", "", `Name: ${name}`, `Email: ${email}`,
      `Mobile: ${phone || "Not provided"}`, `Product or collection: ${product || "Not specified"}`, "",
      "Message:", message,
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
      console.error("Enquiry email failed", error?.code || "unknown");
      return reply(502, { error: "We could not deliver the enquiry right now. Please try again or email us directly." });
    }
  },
};
