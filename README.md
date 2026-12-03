# Omkar Varambale — Portfolio (React 19 + Vite + Bootstrap 5.3)

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # outputs dist/ (+ dist/404.html SPA fallback)
npm run deploy     # gh-pages -d dist
```
Node 20.19+ is required by Vite 8. Delete your old `package-lock.json` / `node_modules` before the first `npm install`.

## What changed
* CRA → **Vite 8**, React 19, React Router 7, Bootstrap 5.3 (reboot, breadcrumbs, utilities). MUI, emotion, styled-components, typewriter-effect and react-scroll were removed (plain CSS + react-icons) — much smaller bundle.
* `src/data/constants.js` is **unchanged** (byte-identical) — all your text, skills, projects, links stay as they were.
* Same purple/magenta palette and light/dark themes (dark theme remembers choice / follows system).
* New: blog (`/blog`, `/blog/:slug`) with breadcrumbs and copy-able code consoles, AI assistant, WhatsApp button, validated contact form.

## Where to edit things
| What | File |
|---|---|
| Portfolio content | `src/data/constants.js` |
| WhatsApp number, default message | `src/data/contact.js` |
| Blog posts | `src/data/blog.js` |
| Colours | `src/styles/theme.css` |
| EmailJS / AI endpoint | `.env` (see `.env.example`) |

## AI assistant
Runs entirely in the browser using your portfolio data (free, no key, instant, nothing sent anywhere).
To let a real LLM answer open-ended questions, set `VITE_AI_ENDPOINT` (+ `VITE_AI_MODEL`) to any OpenAI-compatible
`/chat/completions` URL. Never put a private API key in a `VITE_` variable — it is public in the browser; use a
small proxy (e.g. Cloudflare Worker) instead. If the endpoint fails, the built-in engine answers.

## EmailJS
Form fields sent: `from_email`, `from_name`, `subject`, `message` — your EmailJS template must use these variable names.
In the EmailJS dashboard make sure your production domain is allowed and the template's "To email" is set.
