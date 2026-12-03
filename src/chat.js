// Chat helpers for the hero chat box.
//
// The site is static (GitHub Pages), so it never holds an API key. Questions go
// to a small Cloudflare Worker (see worker/chat-worker.js), which keeps the
// Gemini key as a secret and forwards the conversation. Until CHAT_API_URL is
// set, the chat answers from the simple fallback below.

import { projects } from "./constants";

// Paste the Worker URL here once it is deployed, e.g.
// "https://kamva-chat.<your-subdomain>.workers.dev"
export const CHAT_API_URL = "https://kamva-chat.kamvelihlefatman.workers.dev";

export const PROFILE = {
  name: "Kamvelihle Fatman",
  nickname: "Kamva",
  role: "Full-stack developer",
  location: "Johannesburg, South Africa",
  email: "kamvelihlefatman@gmail.com",
  github: "https://github.com/Kamva-pro",
  skills: [
    "HTML", "CSS", "JavaScript", "TypeScript", "React", "React Native", "Next.js",
    "Node.js", "Express", "PHP", "WordPress", "WooCommerce", "MongoDB", "PostgreSQL",
    "Supabase", "Firebase", "Flutter", "Three.js", "Tailwind CSS", "Bootstrap", "Figma",
  ],
  experience: [
    {
      role: "Junior Web Developer",
      company: "Luminous Graphics",
      notes: "Built and looked after WordPress and Shopify sites. Turned Figma designs into responsive pages.",
    },
    {
      role: "Freelance Developer",
      company: "Self-employed",
      notes: "Builds websites for local businesses that load fast, stay up and show up on Google.",
    },
  ],
  education: [
    { qual: "Web Design", inst: "CodeSpace Academy", notes: "HTML, CSS, JavaScript and UI/UX design." },
    {
      qual: "Software Engineering",
      inst: "WeThinkCode_",
      notes: "Object-oriented programming, software architecture, Agile, testing and CI/CD.",
    },
  ],
};

const projectLines = () =>
  projects
    .map((p) => `- ${p.name} (${p.techStack.join(", ")}, ${p.year}): ${p.description} Link: ${p.link}`)
    .join("\n");

// Sent to the Worker with every request so the bot always matches the site.
export const buildContext = () => `About Kamva:
Name: ${PROFILE.name} (goes by ${PROFILE.nickname})
Role: ${PROFILE.role}, based in ${PROFILE.location}
Email: ${PROFILE.email}
GitHub: ${PROFILE.github}
Skills: ${PROFILE.skills.join(", ")}

Experience:
${PROFILE.experience.map((e) => `- ${e.role} at ${e.company}. ${e.notes}`).join("\n")}

Education:
${PROFILE.education.map((e) => `- ${e.qual} at ${e.inst}. ${e.notes}`).join("\n")}

Projects on this site:
${projectLines()}`;

export async function askWorker(history) {
  const res = await fetch(CHAT_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      context: buildContext(),
      messages: history.slice(-10).map((m) => ({ role: m.role === "user" ? "user" : "model", text: m.text })),
    }),
  });
  if (!res.ok) throw new Error(`Chat request failed: ${res.status}`);
  const data = await res.json();
  if (!data.reply) throw new Error("Empty reply");
  return data.reply;
}

export function fallbackAnswer(question) {
  const t = question.toLowerCase();
  const list = (items) => items.map((i) => `• ${i}`).join("\n");

  if (/\b(hi|hello|hey|sup|yo|howzit|sawubona|molo)\b/.test(t))
    return "Hey! Ask me about Kamva's work, his skills or how to get hold of him.";
  if (/email|contact|reach|hire|available|freelanc|work with/.test(t))
    return `Best way to reach Kamva is email: **${PROFILE.email}**. He's open to freelance work and new roles.`;
  if (/location|based|where|city|live/.test(t))
    return `He's based in ${PROFILE.location}.`;
  if (/skill|tech|stack|know|language|tool/.test(t))
    return `Here's what he works with:\n${list(PROFILE.skills)}`;
  if (/experienc|career|job|luminous/.test(t))
    return PROFILE.experience.map((e) => `**${e.role}**, ${e.company}\n${e.notes}`).join("\n\n");
  if (/education|study|studied|school|codespace|wethink|degree|qualif/.test(t))
    return PROFILE.education.map((e) => `**${e.qual}**, ${e.inst}\n${e.notes}`).join("\n\n");
  if (/project|built|build|portfolio|app|website|site/.test(t))
    return `A few things he's built:\n\n${projects.map((p) => `**${p.name}**\n${p.description}`).join("\n\n")}`;
  if (/github|code|repo/.test(t))
    return `His code is on GitHub: **github.com/Kamva-pro**`;
  if (/who|name|about|tell me/.test(t))
    return `Kamva is a ${PROFILE.role.toLowerCase()} in ${PROFILE.location}. He builds websites and apps for clients and for himself, mostly with React, WordPress and Node.`;
  return "Not sure about that one. Try asking about his **projects**, **skills**, **experience** or how to **contact** him.";
}
