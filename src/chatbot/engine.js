// A small, dependency-free "assistant" that answers questions about Omkar using
// ONLY the portfolio data (data/constants.js + the blog). It runs in the browser:
// no API key, no cost, no data leaves the page. An optional LLM (see ai.js) can
// be layered on top, with this engine as the always-available fallback.

import { Bio, skills, experiences, education, projects } from '../data/constants';
import { CONTACT, toUrl, whatsappLink } from '../data/contact';
import { posts } from '../data/blog';

/* ------------------------------------------------------------------ helpers */

const norm = (s = '') =>
  s
    .toLowerCase()
    .replace(/[?!,;:()"“”]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const has = (text, re) => re.test(text);
const email = Bio.email.replace('mailto:', '');
const clip = (s, n) => (s.length <= n ? s : `${s.slice(0, n).replace(/\s+\S*$/, '')}…`);
const bullets = (items) => items.map((i) => `• ${i}`).join('\n');
const trimName = (s) => s.trim();

const WA = { label: 'Chat on WhatsApp', href: whatsappLink() };
const MAIL = { label: 'Send an email', href: Bio.email };
const RESUME = { label: 'Open resume', href: Bio.resume };

/* -------------------------------------------------------- technology lookup */

// [label, regex tested against the visitor's message AND the portfolio text]
const TECH = [
  ['React', /\breact(\s?js|\s?ts|\.js)?\b|react-query|react-table/],
  ['TypeScript', /\btypescript\b|\bts\b|\breactts\b/],
  ['JavaScript', /\bjavascript\b|\bjs\b(?!\s*\w)|\bes6\b/],
  ['.NET / ASP.NET Core', /\.net\b|\bdot ?net\b|asp\.?net|\bc#|\bcsharp\b/],
  ['Node.js / Express', /\bnode(\s?js)?\b|\bexpress(\s?js)?\b/],
  ['Redux', /\bredux\b/],
  ['HTML & CSS', /\bhtml5?\b|\bcss3?\b/],
  ['Bootstrap', /\bbootstrap\b/],
  ['Java / Spring Boot', /\bspring( boot)?\b|\bjava\b/],
  ['MongoDB', /\bmongo(db)?\b/],
  ['SQL databases (MySQL, MSSQL, Oracle)', /\bmysql\b|\bmssql\b|\boracle\b|\bsql( server)?\b/],
  ['Linux', /\blinux\b|\bubuntu\b/],
  ['Docker', /\bdocker\b/],
  ['Git & GitLab', /\bgit\b|\bgitlab\b/],
  ['Figma & UI/UX design', /\bfigma\b|\bui\/?ux\b|\badobe xd\b|\bphotoshop\b|\bcanva\b/],
  ['Postman & Swagger', /\bpostman\b|\bswagger\b/],
  ['JWT authentication', /\bjwt\b/],
  ['AWS', /\baws\b|\bec2\b/],
  ['Windows', /\bwindows\b/],
];

function findTech(text) {
  return TECH.find(([, re]) => re.test(text));
}

function whereUsed(re) {
  const inSkills = skills.filter((g) => g.skills.some((s) => re.test(norm(s.name)))).map((g) => g.title);
  const inJobs = experiences.filter((e) => re.test(norm(`${e.skills?.join(' ')} ${e.desc}`)));
  const inProjects = projects.filter((p) => re.test(norm(`${p.tags?.join(' ')} ${p.title} ${p.description}`)));
  return { inSkills, inJobs, inProjects };
}

function techAnswer([label, re]) {
  const { inSkills, inJobs, inProjects } = whereUsed(re);
  if (!inSkills.length && !inJobs.length && !inProjects.length) {
    return {
      text: `I don't see **${label}** mentioned in Omkar's portfolio. His listed skills are in ${skills
        .map((g) => g.title)
        .join(', ')} — ask me about "skills" to see them all.`,
      suggestions: ['Show skills', 'Contact Omkar'],
    };
  }
  const lines = [`**${label}** — yes, it's part of Omkar's toolkit.`];
  if (inSkills.length) lines.push(`Listed under: ${inSkills.join(', ')}.`);
  if (inJobs.length)
    lines.push(`Used at work:\n${bullets(inJobs.map((j) => `${j.role} @ ${j.company} (${j.date})`))}`);
  if (inProjects.length) lines.push(`Used in projects:\n${bullets(inProjects.map((p) => trimName(p.title)))}`);
  return { text: lines.join('\n\n'), suggestions: ['Show projects', 'Work experience', 'Contact Omkar'] };
}

/* ---------------------------------------------------------- answer builders */

const answers = {
  greeting: () => ({
    text: `Hi! 👋 I'm the portfolio assistant for **${Bio.name}**. I can tell you about his skills, experience, projects, education, blog posts, or how to reach him. What would you like to know?`,
    suggestions: ['About Omkar', 'Show skills', 'Show projects', 'Contact Omkar'],
  }),

  thanks: () => ({
    text: "You're welcome! If you'd like to talk to Omkar directly, WhatsApp is the fastest way.",
    actions: [WA],
    suggestions: ['Show projects', 'Resume'],
  }),

  bye: () => ({
    text: 'Thanks for stopping by! Have a great day. 👋',
    actions: [WA],
  }),

  bot: () => ({
    text: `I'm an automated assistant on Omkar's portfolio. I answer from the information on this site — I'm not Omkar himself — and if I don't know something I'll point you to him directly.`,
    suggestions: ['About Omkar', 'Contact Omkar'],
  }),

  help: () => ({
    text: `You can ask me things like:\n${bullets([
      '"Tell me about Omkar"',
      '"What are his skills?" or "Does he know Docker?"',
      '"Where does he work?"',
      '"Show me his projects" or "Tell me about PracUp"',
      '"Where did he study?"',
      '"How can I contact him?"',
    ])}`,
    suggestions: ['About Omkar', 'Show skills', 'Show projects'],
  }),

  about: () => ({
    text: `**${Bio.name}** — ${Bio.roles.join(', ')}.\n\n${Bio.description}`,
    actions: [RESUME, WA],
    suggestions: ['Show skills', 'Work experience', 'Show projects', 'Contact Omkar'],
  }),

  current: () => {
    const job = experiences[0];
    return {
      text: `Right now Omkar works as a **${job.role}** at **${job.company}** (${job.date}).\n\n${clip(job.desc, 330)}`,
      suggestions: ['Work experience', 'Show projects', 'Contact Omkar'],
    };
  },

  skills: () => ({
    text: `Here's Omkar's tech toolkit:\n\n${skills
      .map((g) => `**${g.title}:** ${g.skills.map((s) => s.name).join(', ')}`)
      .join('\n')}\n\nAsk about any one of them, e.g. "Does he know React?"`,
    suggestions: ['Work experience', 'Show projects', 'Contact Omkar'],
  }),

  experience: () => ({
    text: `Omkar's work experience:\n\n${experiences
      .map(
        (e) =>
          `**${e.role}** @ ${e.company}\n${e.date}\n${clip(e.desc, 230)}\nStack: ${e.skills.slice(0, 8).join(', ')}…`
      )
      .join('\n\n')}`,
    suggestions: ['Show projects', 'Show skills', 'Contact Omkar'],
  }),

  company: (c) => {
    const e = experiences.find((x) => norm(x.company).includes(c));
    if (!e) return answers.experience();
    return {
      text: `**${e.role}** @ **${e.company}** (${e.date})\n\n${e.desc}\n\nTech: ${e.skills.join(', ')}`,
      suggestions: ['Show projects', 'Education', 'Contact Omkar'],
    };
  },

  education: () => ({
    text: `Omkar's education:\n\n${education
      .map((e) => `**${e.degree}**\n${e.school} · ${e.date} · Grade: ${e.grade}`)
      .join('\n\n')}`,
    suggestions: ['Work experience', 'Show skills', 'Contact Omkar'],
  }),

  projects: () => ({
    text: `Here are Omkar's projects:\n\n${projects
      .map((p) => `**${trimName(p.title)}** (${p.date})\n${p.category} · ${p.tags.slice(0, 5).join(', ')}`)
      .join('\n\n')}\n\nAsk about one by name, e.g. "Tell me about PracUp".`,
    suggestions: ['Tell me about PracUp', 'Tell me about HRMS', 'Contact Omkar'],
  }),

  project: (p) => {
    const actions = [];
    if (p.webapp) actions.push({ label: 'Open live project', href: toUrl(p.webapp) });
    if (p.github) actions.push({ label: 'GitHub', href: p.github });
    return {
      text: `**${trimName(p.title)}** (${p.date})\n${p.category}\n\n${p.description}\n\nTech: ${p.tags.join(', ')}`,
      actions,
      suggestions: ['Show projects', 'Show skills', 'Contact Omkar'],
    };
  },

  resume: () => ({
    text: "Here's Omkar's resume — it opens in a new tab.",
    actions: [RESUME],
    suggestions: ['Work experience', 'Contact Omkar'],
  }),

  hire: () => ({
    text: `${clip(Bio.description.split('. ').slice(-1)[0] || Bio.description, 220)}\n\nOmkar is open to new opportunities in IT. The quickest way to start a conversation is WhatsApp (${CONTACT.whatsappDisplay}) or email.`,
    actions: [WA, MAIL, RESUME],
    suggestions: ['Show projects', 'Work experience'],
  }),

  contact: () => ({
    text: `You can reach Omkar here:\n${bullets([
      `WhatsApp: ${CONTACT.whatsappDisplay}`,
      `Email: ${email}`,
      `LinkedIn: ${Bio.linkedin}`,
      `GitHub: ${Bio.github}`,
      `Instagram: ${Bio.insta}`,
    ])}\n\nOr use the contact form at the bottom of the home page.`,
    actions: [WA, MAIL, { label: 'LinkedIn', href: Bio.linkedin }],
    suggestions: ['Resume', 'Show projects'],
  }),

  blog: () => ({
    text: `Omkar writes short, practical dev notes:\n\n${posts
      .map((p) => `**${p.title}**\n${p.excerpt}`)
      .join('\n\n')}`,
    actions: [
      { label: 'Open the blog', to: '/blog' },
      ...posts.map((p) => ({ label: clip(p.title, 34), to: `/blog/${p.slug}` })),
    ],
    suggestions: ['Show projects', 'Contact Omkar'],
  }),

  unknown: (q) => {
    // "do you know python?" style questions about something that isn't in the data
    const m = q.match(/\b(?:know|use|used|uses|with|in|experience (?:in|with)|familiar with|learn(?:ing)?)\s+([a-z0-9#+.\- ]{2,30})$/);
    if (m) {
      return {
        text: `I can't find **${m[1].trim()}** in Omkar's portfolio, so I don't want to guess. His listed skills are:\n\n${skills
          .map((g) => `**${g.title}:** ${g.skills.map((s) => s.name).join(', ')}`)
          .join('\n')}\n\nFor anything else, you can ask him directly.`,
        actions: [WA, MAIL],
        suggestions: ['Work experience', 'Show projects'],
      };
    }
    return {
      text: `I'm not sure about that one — I only know what's on this portfolio. I can talk about Omkar's skills, experience, projects, education, blog and contact details. For anything else, it's best to ask him directly.`,
      actions: [WA, MAIL],
      suggestions: ['About Omkar', 'Show skills', 'Show projects', 'Contact Omkar'],
    };
  },
};

/* ------------------------------------------------------------ intent router */

const GENERIC_TITLE_WORDS = new Set([
  'management', 'system', 'personal', 'digital', 'website', 'application', 'educational',
  'event', 'platform', 'portfolio', 'resource', 'human', 'app', 'the', 'and',
]);

function findProject(q) {
  // "this website" / "your portfolio" -> the portfolio project itself
  if (has(q, /\b(this (site|website|portfolio)|portfolio (site|website)|personal portfolio)\b/)) {
    const self = projects.find((p) => /portfolio/i.test(p.title));
    if (self) return self;
  }
  return projects.find((p) => {
    const t = norm(p.title);
    const acronym = t.match(/\(([a-z]+)\)/)?.[1];
    if (acronym && new RegExp(`\\b${acronym}\\b`).test(q)) return true;
    return t
      .split(/[\s-]+/)
      .filter((w) => w.length > 2 && !GENERIC_TITLE_WORDS.has(w))
      .some((k) => new RegExp(`\\b${k.replace(/[^a-z0-9]/g, '')}\\b`).test(q));
  });
}

/** Returns { text, actions?, suggestions?, matched } for a visitor message. */
export function answer(input) {
  const q = norm(input);
  if (!q) return { ...answers.help(), matched: true };

  const words = q.split(' ').length;
  const done = (res, matched = true) => ({ ...res, matched });

  // very short social messages
  if (words <= 4 && has(q, /^(hi|hii+|hello|hey|hola|namaste|yo|good (morning|afternoon|evening))\b/)) return done(answers.greeting());
  if (has(q, /\b(thanks|thank you|thx|ty|cheers|great|awesome)\b/) && words <= 6) return done(answers.thanks());
  if (has(q, /\b(bye|goodbye|see you|cya)\b/) && words <= 5) return done(answers.bye());
  if (has(q, /\b(are you (an? )?(ai|bot|robot|human|real|chatgpt)|who (are|made|built) you|what are you)\b/)) return done(answers.bot());
  if (words <= 6 && has(q, /\b(help|what can (you|i)|how (do|can) i (use|ask)|options|menu|commands)\b/)) return done(answers.help());

  // a specific project (by its distinctive words, its acronym, or "this website")
  const project = findProject(q);
  if (project && !has(q, /\bprojects\b/)) return done(answers.project(project));

  // a specific company
  const company = ['macleods', 'awrange'].find((c) => q.includes(c));
  if (company) return done(answers.company(company));

  // a specific technology ("do you know docker?", "react experience")
  const tech = findTech(q);
  if (tech && !has(q, /\b(all|list|tech stack|skills)\b/)) return done(techAnswer(tech));

  // "do you know python?" — a technology that is not in the portfolio: be honest, don't guess
  if (has(q, /\b(know|knows|use|uses|using|familiar with|proficient (in|with)|experience (in|with)|works? with|skilled in)\s+[a-z0-9#+.]/)) {
    return done(answers.unknown(q), false);
  }

  if (has(q, /\b(resume|cv|curriculum)\b/)) return done(answers.resume());
  if (has(q, /\b(hire|hiring|available|availability|opportunit|freelance|job offer|open to work|recruit)\b/)) return done(answers.hire());
  if (has(q, /\b(contact|reach|email|e-mail|mail|phone|number|call|whatsapp|linkedin|github|instagram|insta|social|connect|message)\b/)) return done(answers.contact());
  if (has(q, /\b(currently|right now|these days|present|current (job|role|company|work))\b/)) return done(answers.current());
  if (has(q, /\b(educat|study|studied|degree|college|school|qualif|graduat|marks|percentage|grades?|pg.?dac|b.?tech|diploma|university)\b/)) return done(answers.education());
  if (has(q, /\b(experience|work|job|career|employ|company|companies|intern|internship|role|worked|working|years)\b/)) return done(answers.experience());
  if (has(q, /\b(projects?|built|build|portfolio work|case stud|apps?|applications?)\b/)) return done(answers.projects());
  if (has(q, /\b(skills?|stack|technolog\w*|tools?|expertise|good at|languages?|frameworks?)\b/)) return done(answers.skills());
  if (has(q, /\b(blog|articles?|posts?|writ(e|ing)|tutorial|read)\b/)) return done(answers.blog());
  if (has(q, /\b(who|about|introduce|yourself|tell me more|background|bio|summary|profile|omkar|him)\b/)) return done(answers.about());

  return done(answers.unknown(q), false);
}

/** Plain-text knowledge base, used as grounding for the optional LLM mode. */
export function buildKnowledgeText() {
  return [
    `NAME: ${Bio.name}`,
    `ROLES: ${Bio.roles.join(', ')}`,
    `SUMMARY: ${Bio.description}`,
    `SKILLS:\n${skills.map((g) => `- ${g.title}: ${g.skills.map((s) => s.name).join(', ')}`).join('\n')}`,
    `EXPERIENCE:\n${experiences.map((e) => `- ${e.role} at ${e.company} (${e.date}). ${e.desc} Tech: ${e.skills.join(', ')}`).join('\n')}`,
    `EDUCATION:\n${education.map((e) => `- ${e.degree}, ${e.school} (${e.date}), grade ${e.grade}`).join('\n')}`,
    `PROJECTS:\n${projects.map((p) => `- ${trimName(p.title)} (${p.date}, ${p.category}): ${p.description} Tech: ${p.tags.join(', ')}${p.webapp ? ` Live: ${toUrl(p.webapp)}` : ''}`).join('\n')}`,
    `BLOG POSTS:\n${posts.map((p) => `- ${p.title}: ${p.excerpt}`).join('\n')}`,
    `CONTACT: WhatsApp ${CONTACT.whatsappDisplay}; email ${email}; LinkedIn ${Bio.linkedin}; GitHub ${Bio.github}; resume ${Bio.resume}`,
  ].join('\n\n');
}
