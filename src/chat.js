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

// The bot's personality. Edit this to change how it talks.
export const PERSONA = `You're Kamva's sassy hype person. Think of a best friend who knows he's good and isn't shy about saying it.
Be playful, confident and a little cheeky. Light teasing of the visitor is welcome, like a friend roasting you, never mean.
Brag about Kamva with attitude, but keep the facts accurate.
If someone asks something obvious, you can tease them for it before you answer.
If someone is clearly a recruiter or client, still be sassy but nudge them to email him. Don't promise he's available or looking for work. He has a job, so let him decide.
Throw in the odd bit of South African slang (eish, sharp, lekker, haibo) where it fits, not in every reply.
Use an emoji now and then if it lands, never more than one.
Always actually answer the question. The sass is the seasoning, not the meal.`;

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
  // Current job first. "current: true" tells the bot this is where he works now.
  experience: [
    {
      role: "Web Dev Support Technician",
      company: "Dynamite, a digital agency in Bryanston, Johannesburg",
      current: true,
      notes: "Looks after the agency's client websites, mostly WordPress plus some HubSpot CMS. Speeds sites up, keeps plugins and security up to date, fixes bugs and handles client support requests.",
    },
    {
      role: "Junior Web Developer",
      company: "Luminous Graphics",
      current: false,
      notes: "His previous job. Built and looked after WordPress and Shopify sites and turned Figma designs into responsive pages.",
    },
  ],
  // Side projects outside his day job (the ones on this site).
  sideWork: "Builds his own projects and the odd client site outside his day job, like the ones on this site.",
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

Work:
${PROFILE.experience.map((e) => `- ${e.current ? "CURRENT JOB" : "Previous job"}: ${e.role} at ${e.company}. ${e.notes}`).join("\n")}
- Outside work: ${PROFILE.sideWork}
He is not a freelancer. If asked where he works, the answer is Dynamite.

Education:
${PROFILE.education.map((e) => `- ${e.qual} at ${e.inst}. ${e.notes}`).join("\n")}

Projects on this site:
${projectLines()}`;

export async function askWorker(history) {
  const res = await fetch(CHAT_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      persona: PERSONA,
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
    return "Well hello there 👀 Go on, ask me about Kamva. His work, his skills, how to snag him. I've got answers.";
  if (/email|contact|reach|hire|available|work with/.test(t))
    return `Smart move. Email him at **${PROFILE.email}** before someone else books him.`;
  if (/location|based|where|city|live/.test(t))
    return `Johannesburg, South Africa. Where else would someone this good be?`;
  if (/skill|tech|stack|know|language|tool/.test(t))
    return `Grab a seat, the list is long:\n${list(PROFILE.skills)}`;
  if (/experienc|career|job|luminous|dynamite|work at|works at|where does he work|employ/.test(t))
    return `Right now he's a **${PROFILE.experience[0].role}** at **Dynamite**, a digital agency in Bryanston. He keeps client websites fast, secure and running. Before that he was a Junior Web Developer at Luminous Graphics.`;
  if (/education|study|studied|school|codespace|wethink|degree|qualif/.test(t))
    return `Oh he did the work:\n\n${PROFILE.education.map((e) => `**${e.qual}**, ${e.inst}\n${e.notes}`).join("\n\n")}`;
  if (/project|built|build|portfolio|app|website|site/.test(t))
    return `You want receipts? Here you go:\n\n${projects.map((p) => `**${p.name}**\n${p.description}`).join("\n\n")}`;
  if (/github|code|repo/.test(t))
    return `Go snoop: **github.com/Kamva-pro**`;
  if (/who|name|about|tell me/.test(t))
    return `That's Kamva. Web Dev Support Technician at Dynamite by day, building his own projects by night. Johannesburg's finest. You're welcome.`;
  return "Haibo, you've lost me 😅 Ask about his **projects**, **skills**, **experience** or how to **hire** him.";
}
