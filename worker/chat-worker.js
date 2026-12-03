// Cloudflare Worker that lets the portfolio chat talk to Gemini without
// putting the API key in the website.
//
// Setup (Cloudflare dashboard):
// 1. Workers & Pages > Create > Create Worker. Name it e.g. "kamva-chat" and deploy.
// 2. Edit code, paste this whole file, Deploy.
// 3. Settings > Variables and Secrets > Add:
//      GEMINI_API_KEY  (type: Secret)  your key from aistudio.google.com/apikey
//      GEMINI_MODEL    (type: Text, optional)  defaults to gemini-3.5-flash-lite
// 4. Copy the Worker URL (https://kamva-chat.<you>.workers.dev) into
//    CHAT_API_URL in src/chat.js.

const ALLOWED_ORIGINS = [
  "https://kamva-pro.github.io",
  "http://localhost:5173",
  "http://localhost:4173",
];

// Ground rules that always apply. The personality itself comes from the site
// (PERSONA in src/chat.js), so tone tweaks don't need a Worker redeploy.
const RULES = `You answer visitors' questions on Kamvelihle "Kamva" Fatman's portfolio site.
Only use the facts provided below. If you don't know something, say so and suggest emailing him.
Never make up projects, jobs, clients or numbers.
Keep replies short: one to three sentences unless someone asks for a list.
Refer to Kamva in the third person.
Teasing is fine but never be cruel, never swear and never insult anyone's looks, race, gender or background.
Don't use em dashes.
If the question has nothing to do with Kamva or his work, steer back in one line.`;

function cors(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = { ...cors(origin), "Content-Type": "application/json" };

    if (request.method === "OPTIONS") return new Response(null, { headers });
    if (request.method !== "POST") return new Response("Not found", { status: 404, headers });
    if (!ALLOWED_ORIGINS.includes(origin)) {
      return new Response(JSON.stringify({ error: "Origin not allowed" }), { status: 403, headers });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response(JSON.stringify({ error: "Bad JSON" }), { status: 400, headers });
    }

    const context = String(body.context || "").slice(0, 8000);
    const persona = String(body.persona || "").slice(0, 2000);
    const messages = Array.isArray(body.messages) ? body.messages.slice(-10) : [];
    const contents = messages
      .filter((m) => m && typeof m.text === "string" && m.text.trim())
      .map((m) => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.text.slice(0, 1000) }],
      }));
    if (!contents.length || contents[contents.length - 1].role !== "user") {
      return new Response(JSON.stringify({ error: "No question" }), { status: 400, headers });
    }

    const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: `${RULES}\n\nPersonality:\n${persona}\n\n${context}` }] },
          contents,
          generationConfig: { maxOutputTokens: 600, temperature: 0.9 },
        }),
      }
    );

    if (!res.ok) {
      const detail = await res.text();
      console.log("Gemini error", res.status, detail);
      return new Response(JSON.stringify({ error: "Upstream error" }), { status: 502, headers });
    }

    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim();
    return new Response(JSON.stringify({ reply: reply || "" }), { headers });
  },
};
