// Blog posts. These two are sample articles — edit/replace them freely.
//
// Content is an array of blocks:
//   { type: 'p', text }                       paragraph (supports `code`, **bold**, [links](url))
//   { type: 'h2' | 'h3', text }               headings
//   { type: 'ul' | 'ol', items: [text, ...] } lists
//   { type: 'code', lang, filename, code }    console block with copy button
//   { type: 'callout', tone: 'tip'|'warn'|'note', title, text }

export const posts = [
  {
    slug: 'jwt-auth-react-dotnet-core',
    title: 'Secure JWT Auth with React and ASP.NET Core 8 (Access + Refresh Tokens)',
    excerpt:
      'A practical setup I use in full-stack projects: short-lived access tokens, a rotating refresh token in an HttpOnly cookie, and an Axios interceptor that refreshes silently.',
    date: '2026-11-10',
    tags: ['React', 'TypeScript', '.NET Core', 'JWT'],
    content: [
      {
        type: 'p',
        text: 'Most login tutorials stop at "generate a token and store it in `localStorage`". That works in a demo, but it leaves you with a long-lived token that any XSS bug can steal. Here is the pattern I prefer for real apps: a **short-lived access token** kept in memory, and a **refresh token** that lives in an `HttpOnly` cookie.',
      },
      { type: 'h2', text: 'The flow in one minute' },
      {
        type: 'ol',
        items: [
          'The user logs in. The API returns an access token (15 min) in the JSON body and sets a refresh token cookie.',
          'React keeps the access token in a module variable and sends it as `Authorization: Bearer ...`.',
          'When the API answers `401`, an interceptor calls `/auth/refresh` once, stores the new access token and replays the failed request.',
          'On logout the server deletes the refresh token and clears the cookie.',
        ],
      },
      { type: 'h2', text: '1. Configure JWT validation in ASP.NET Core 8' },
      {
        type: 'p',
        text: 'Register the JWT bearer scheme and validate issuer, audience, lifetime and the signing key. Keep the key in user-secrets or an environment variable — never in source control.',
      },
      {
        type: 'code',
        lang: 'csharp',
        filename: 'Program.cs',
        code: `using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!)),
            ClockSkew = TimeSpan.FromSeconds(30)
        };
    });

builder.Services.AddAuthorization();

var app = builder.Build();

app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/me", (ClaimsPrincipal user) =>
        Results.Ok(new { id = user.FindFirstValue(ClaimTypes.NameIdentifier) }))
   .RequireAuthorization();

app.Run();`,
      },
      {
        type: 'callout',
        tone: 'warn',
        title: 'Key length matters',
        text: 'HMAC-SHA256 needs a key of at least 32 bytes. A short key throws at runtime, so generate a long random one and keep it out of the repo.',
      },
      { type: 'h2', text: '2. Issue the tokens' },
      {
        type: 'p',
        text: 'The access token is a signed JWT. The refresh token is just a long random string — store a **hash** of it in your database together with its expiry, so a leaked database does not leak usable tokens.',
      },
      {
        type: 'code',
        lang: 'csharp',
        filename: 'TokenService.cs',
        code: `using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.IdentityModel.Tokens;

public class TokenService(IConfiguration config)
{
    public string CreateAccessToken(string userId, string role)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(config["Jwt:Key"]!));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, userId),
            new Claim(ClaimTypes.Role, role),
            new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var token = new JwtSecurityToken(
            issuer: config["Jwt:Issuer"],
            audience: config["Jwt:Audience"],
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(15),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public string CreateRefreshToken() =>
        Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
}`,
      },
      {
        type: 'p',
        text: 'When you set the refresh cookie, make it `HttpOnly`, `Secure` and `SameSite=Strict` (or `Lax` if your front end lives on another subdomain), and scope its `Path` to the refresh endpoint.',
      },
      { type: 'h2', text: '3. Refresh silently with an Axios interceptor' },
      {
        type: 'p',
        text: 'The important detail is the shared `refreshing` promise. If five requests fail with `401` at the same moment, only one refresh call is made and the other four wait for it.',
      },
      {
        type: 'code',
        lang: 'ts',
        filename: 'api.ts',
        code: `import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

const API_URL = import.meta.env.VITE_API_URL;

export const api = axios.create({ baseURL: API_URL, withCredentials: true });

let accessToken: string | null = null;
export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = \`Bearer \${accessToken}\`;
  return config;
});

let refreshing: Promise<string> | null = null;

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status !== 401 || original._retry) throw error;
    original._retry = true;

    refreshing ??= axios
      .post<{ accessToken: string }>(\`\${API_URL}/auth/refresh\`, null, { withCredentials: true })
      .then((res) => res.data.accessToken)
      .finally(() => {
        refreshing = null;
      });

    const token = await refreshing;
    setAccessToken(token);
    original.headers.Authorization = \`Bearer \${token}\`;
    return api(original);
  }
);`,
      },
      { type: 'h2', text: 'Checklist before you ship' },
      {
        type: 'ul',
        items: [
          'Access tokens expire in minutes, not days.',
          'Refresh tokens are random, hashed at rest, rotated on every use and revocable.',
          'Cookies are `HttpOnly` + `Secure`, and CORS only allows your real origin with credentials.',
          'Login and refresh endpoints are rate limited.',
          'Test the unhappy paths: expired token, revoked token, parallel requests.',
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Takeaway',
        text: 'Keeping the access token in memory and the refresh token in an HttpOnly cookie removes the most common token-theft path without making the UX any worse.',
      },
    ],
  },
  {
    slug: 'deploy-react-dotnet-linux-nginx',
    title: 'Deploy a React + .NET 8 App on Linux with Nginx and systemd',
    excerpt:
      'From `dotnet publish` to HTTPS: run the API as a systemd service, serve the React build with Nginx, proxy /api, and debug it with journalctl.',
    date: '2026-11-18',
    tags: ['Linux', 'Nginx', 'DevOps', '.NET Core'],
    content: [
      {
        type: 'p',
        text: 'Shipping to a plain Linux VPS is less scary than it sounds. The whole setup is three moving parts: **Nginx** serves the React build and proxies `/api`, **Kestrel** runs your .NET API, and **systemd** keeps the API alive and restarts it after a crash or reboot.',
      },
      { type: 'h2', text: '1. Build and copy the files' },
      {
        type: 'p',
        text: 'Build both projects, then copy the output to a folder the web user can read. I keep the API and the static site side by side.',
      },
      {
        type: 'code',
        lang: 'bash',
        filename: 'terminal',
        code: `# API
dotnet publish -c Release -o ./publish
sudo mkdir -p /var/www/myapp/api /var/www/myapp/web
sudo rsync -a --delete ./publish/ /var/www/myapp/api/

# React (Vite) build
npm ci
npm run build
sudo rsync -a --delete ./dist/ /var/www/myapp/web/

sudo chown -R www-data:www-data /var/www/myapp`,
      },
      { type: 'h2', text: '2. Run the API as a systemd service' },
      {
        type: 'p',
        text: 'Bind Kestrel to localhost only — Nginx is the public entry point. `Restart=always` brings the API back if it ever exits.',
      },
      {
        type: 'code',
        lang: 'ini',
        filename: '/etc/systemd/system/myapp-api.service',
        code: `[Unit]
Description=MyApp .NET API
After=network.target

[Service]
WorkingDirectory=/var/www/myapp/api
ExecStart=/usr/bin/dotnet /var/www/myapp/api/MyApp.Api.dll
Restart=always
RestartSec=5
User=www-data
SyslogIdentifier=myapp-api
Environment=ASPNETCORE_ENVIRONMENT=Production
Environment=ASPNETCORE_URLS=http://127.0.0.1:5000

[Install]
WantedBy=multi-user.target`,
      },
      {
        type: 'code',
        lang: 'bash',
        filename: 'terminal',
        code: `sudo systemctl daemon-reload
sudo systemctl enable --now myapp-api
sudo systemctl status myapp-api

# follow the logs live
journalctl -u myapp-api -f`,
      },
      { type: 'h2', text: '3. Nginx: static files + API proxy' },
      {
        type: 'p',
        text: 'The `try_files` line is what makes client-side routes like `/blog/my-post` work after a browser refresh — unknown paths fall back to `index.html`.',
      },
      {
        type: 'code',
        lang: 'nginx',
        filename: '/etc/nginx/sites-available/myapp',
        code: `server {
    listen 80;
    server_name example.com www.example.com;

    root /var/www/myapp/web;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}`,
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Behind a proxy?',
        text: 'Tell ASP.NET Core to trust the forwarded headers with `app.UseForwardedHeaders(...)`, otherwise it will think every request is plain HTTP from 127.0.0.1.',
      },
      { type: 'h2', text: '4. Enable the site and add HTTPS' },
      {
        type: 'code',
        lang: 'bash',
        filename: 'terminal',
        code: `sudo ln -s /etc/nginx/sites-available/myapp /etc/nginx/sites-enabled/myapp
sudo nginx -t && sudo systemctl reload nginx

# free TLS certificate from Let's Encrypt
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d example.com -d www.example.com`,
      },
      { type: 'h2', text: 'When something breaks' },
      {
        type: 'ul',
        items: [
          '**502 Bad Gateway** — the API is not running or listens on another port. Check `systemctl status myapp-api`.',
          '**404 on refresh** — the `try_files ... /index.html` fallback is missing.',
          '**CORS errors** — requests should go through `/api` on the same origin, so you should not need CORS in production at all.',
          '**Changes not showing** — you reloaded Nginx but not the API. Run `sudo systemctl restart myapp-api` after copying a new build.',
        ],
      },
    ],
  },
  {
    slug: 'industrial-git',
    title: 'Industrial Git: Advanced Concepts for Real-World Source Code Management',
    excerpt:
      'Interactive rebase, cherry-pick, revert, reverting a merge, stash and a safe team workflow: the Git skills that separate daily use from industry-grade use.',
    date: '2026-12-15',
    tags: ['Git', 'DevOps', 'Version Control', 'GitHub'],
    content: [
      {
        type: 'p',
        text: 'In a software company, **the source code is the intellectual property**. Source Code Management (SCM) is how a team protects it, reviews it and ships it safely. **Git** is the most widely used SCM tool, and platforms like **GitHub, GitLab and Bitbucket** add pull requests, code review and CI/CD on top of it. Most of us start with `add`, `commit` and `push`. This post covers the next level: the commands you reach for when real projects get messy.',
      },
      { type: 'h2', text: 'The everyday workflow (quick recap)' },
      {
        type: 'p',
        text: 'Before the advanced part, here is the loop every industry team follows: create a private repo, clone it, work on a feature branch, push it, and raise a **Pull Request (PR)** or **Merge Request (MR)** so teammates can review and resolve conflicts in the UI before anything reaches `main`.',
      },
      {
        type: 'code',
        lang: 'bash',
        filename: 'terminal',
        code: `# one-time identity setup
git config --global user.name "your-name"
git config --global user.email "you@company.com"
git config --list

# start work
git clone <repository_url>
git checkout -b feature/login-page

# save and share
git status
git add .
git commit -m "Add login page"
git push origin feature/login-page
# now open a Pull Request on GitHub / GitLab`,
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Never work directly on main',
        text: 'In most companies `main` is protected. You branch, push, raise a PR, get a review and only then merge. Branches are cheap, so use them for every change.',
      },
      { type: 'h2', text: '1. Reverting a merge ("reverse merge")' },
      {
        type: 'p',
        text: 'Sometimes a merged branch breaks production and you need to **go back to an earlier state of the code**. Be careful with the common description of a "reverse merge" as merging an old commit into your branch: Git sees that old commit is already part of your history and answers `Already up to date`, so nothing changes. To really roll the content back you have two safe options.',
      },
      {
        type: 'code',
        lang: 'bash',
        filename: 'terminal',
        code: `# Option A: undo a merge commit (-m 1 keeps the main line as the parent)
git revert -m 1 <merge-commit-hash>

# Option B: restore the files as they were at an earlier commit,
# then commit that state as a new commit
git checkout <good-commit-hash> -- .
git commit -m "Restore code to <good-commit-hash>"`,
      },
      {
        type: 'p',
        text: 'Both options add a **new commit** on top and leave the old history untouched, which is exactly what you want on a shared branch.',
      },
      { type: 'h2', text: '2. Interactive rebase' },
      {
        type: 'p',
        text: 'Rebasing lets you **rewrite commit history**. With `git rebase -i` you can reorder, reword, squash or drop commits, so a messy branch full of "fix", "fix again" and "wip" becomes a clean, reviewable story.',
      },
      {
        type: 'code',
        lang: 'bash',
        filename: 'terminal',
        code: `git rebase -i HEAD~3

# the editor opens with the last 3 commits:
# pick   a1b2c3d Add login form
# squash e4f5g6h Fix typo
# drop   i7j8k9l Debug logging`,
      },
      {
        type: 'ul',
        items: [
          '**pick**: keep the commit as it is.',
          '**squash**: merge the commit into the one above it.',
          '**reword**: keep the changes but edit the message.',
          '**drop**: delete the commit completely.',
        ],
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Golden rule of rebasing',
        text: 'Only rebase commits that you have **not shared**. Rewriting commits others already pulled forces them into painful conflicts. If you must push a rebased branch, use `git push --force-with-lease`, never a plain `--force`.',
      },
      { type: 'h2', text: '3. Cherry-pick' },
      {
        type: 'p',
        text: 'Cherry-picking applies **one specific commit** from another branch onto your current branch. It is perfect for a hotfix that must reach a release branch without bringing along everything else.',
      },
      {
        type: 'code',
        lang: 'bash',
        filename: 'terminal',
        code: `git log --oneline            # find the commit hash
git checkout release/1.2
git cherry-pick <commit-hash>`,
      },
      { type: 'h2', text: '4. Revert' },
      {
        type: 'p',
        text: '`git revert` creates a **new commit that undoes** an earlier one. History is not rewritten, so it is the safe choice for anything already pushed.',
      },
      {
        type: 'code',
        lang: 'bash',
        filename: 'terminal',
        code: `git revert <commit-hash>`,
      },
      {
        type: 'p',
        text: 'Compare it with `git reset`: reset moves the branch pointer backwards and **removes** commits from history, while revert **adds** a commit that cancels them out.',
      },
      {
        type: 'code',
        lang: 'bash',
        filename: 'terminal',
        code: `git reset HEAD~1          # undo last commit, keep changes in your files
git reset --hard HEAD~1   # undo last commit AND throw the changes away
git restore .             # discard all uncommitted changes in tracked files`,
      },
      { type: 'h2', text: '5. Stash management' },
      {
        type: 'p',
        text: 'Need to switch branches or pull the latest code, but your work is not ready to commit? **Stash** saves your uncommitted changes on a shelf so you can come back to them.',
      },
      {
        type: 'code',
        lang: 'bash',
        filename: 'terminal',
        code: `git stash               # shelve current changes
git stash list          # see everything on the shelf
git stash pop           # re-apply the latest stash and remove it
git stash apply         # re-apply but keep it on the shelf`,
      },
      { type: 'h2', text: '6. Keeping a fork in sync' },
      {
        type: 'p',
        text: 'When you contribute to an open source project or work from a fork, add the original repository as `upstream` and pull its changes regularly.',
      },
      {
        type: 'code',
        lang: 'bash',
        filename: 'terminal',
        code: `git remote add upstream <original_repository_url>
git remote -v
git fetch upstream
git merge upstream/main`,
      },
      { type: 'h2', text: '7. Patches, inspection and cleanup' },
      {
        type: 'code',
        lang: 'bash',
        filename: 'terminal',
        code: `git diff                       # unstaged changes
git diff main feature/login    # compare two branches
git log --stat                 # commits with changed-file stats
git show <commit-hash>         # details of one commit

git format-patch -1 <commit-hash>   # export a commit as a patch file
git apply <patch-file-name>         # apply a patch file

git branch -d feature/login         # delete a merged branch
git branch -D feature/login         # force delete an unmerged branch
git push origin --delete feature/login   # delete it on the remote`,
      },
      { type: 'h2', text: 'Use .gitignore from day one' },
      {
        type: 'p',
        text: 'Create a `.gitignore` file when you start the project and list the files Git should never track: build output, `node_modules`, logs and secrets such as `.env` files. Patterns like `*.log` match by extension.',
      },
      {
        type: 'code',
        lang: 'bash',
        filename: '.gitignore',
        code: `node_modules/
dist/
bin/
obj/
*.log
.env`,
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Already tracked a file by mistake?',
        text: 'Adding it to `.gitignore` is not enough. Run `git rm --cached <file>` first so Git stops tracking it, then commit.',
      },
      { type: 'h2', text: 'Starting from an existing local project' },
      {
        type: 'code',
        lang: 'bash',
        filename: 'terminal',
        code: `git init
git add .
git commit -m "Initial commit"
git remote add origin <repository_url>
git branch -M main
git push -u origin main    # -u remembers it, so next time just: git push`,
      },
      { type: 'h2', text: 'Which command when?' },
      {
        type: 'ul',
        items: [
          '**Messy local commits before a PR** — `git rebase -i`.',
          '**One fix needed on another branch** — `git cherry-pick`.',
          '**A pushed commit or merge broke things** — `git revert`.',
          '**Half-finished work, need to switch branches** — `git stash`.',
          '**Undo local work that was never pushed** — `git reset` or `git restore`.',
        ],
      },
      {
        type: 'p',
        text: 'Master these five ideas and you will recover from almost any Git problem calmly, which is exactly what teams expect from a developer working on shared, production code.',
      },
    ],
  },
  {
    slug: 'pharmalens-ai-document-extraction',
    title: 'PharmaLens: Turning Pharma Documents into Structured JSON with AI',
    excerpt:
      'How I built an AI pipeline that reads PDFs, DOCX and text files, extracts 40+ regulatory fields with an LLM (Groq, Hugging Face or a local Qwen), validates them with Zod and saves clean JSON ready for a database.',
    date: '2026-12-15',
    tags: ['AI', 'LLM', 'Node.js', 'TypeScript', 'Pharma'],
    content: [
      {
        type: 'p',
        text: 'Pharmaceutical companies live in documents: WHO approval packages, SOPs, dossiers, specification sheets. Most of that data is locked inside PDFs and Word files, and someone has to read them and copy values into a system by hand. It is slow, boring and easy to get wrong. **PharmaLens** is my answer: an AI document extractor that reads a document, pulls out the key regulatory fields and returns **clean, validated JSON** that can go straight into a database.',
      },
      { type: 'h2', text: 'The problem' },
      {
        type: 'ul',
        items: [
          '**Unstructured input** — the same information appears in PDFs, DOCX, plain text and even scanned images.',
          '**Long documents** — approval packages are far bigger than an LLM context window comfortably handles.',
          '**Multi-value fields** — one product can have several strengths, API vendors, manufacturing sites and pack sizes.',
          '**Zero tolerance for errors** — in a regulated industry a wrong DMF number or shelf life is not acceptable.',
        ],
      },
      { type: 'h2', text: 'The big picture' },
      {
        type: 'p',
        text: 'The idea is simple: **you give it a document, it gives you JSON**. Under the hood it is a pipeline of small, single-purpose steps.',
      },
      {
        type: 'code',
        lang: 'text',
        filename: 'pipeline',
        code: `Document (.pdf / .docx / .txt / image)
   -> Text extraction  (pdf-parse, mammoth, OCR for images)
   -> Smart chunking   (semantic splits + overlap)
   -> LLM extraction   (Groq / Hugging Face / local Qwen via Ollama)
   -> Merge + dedupe   (combine chunk results)
   -> Validation       (Zod schema + confidence scores)
   -> JSON output      (file, REST API response or database)`,
      },
      { type: 'h2', text: '1. Reading any document' },
      {
        type: 'p',
        text: 'A small dispatcher looks at the file extension and routes it to the right extractor: `pdf-parse` for PDFs, `mammoth` for DOCX and a simple reader for TXT. Everything ends up as plain text, so the rest of the pipeline never cares about the original format. Scanned documents and JPG or PNG images need an extra OCR step first (for example Tesseract or a vision model) that turns pixels into text and then joins the same pipeline.',
      },
      { type: 'h2', text: '2. Smart chunking' },
      {
        type: 'p',
        text: 'LLMs have limits on how much they can read and write at once. PharmaLens splits large documents at **semantic boundaries** (headings and paragraphs, not in the middle of a sentence) and adds a small **overlap** between chunks so a table row or sentence on the boundary is not lost.',
      },
      {
        type: 'code',
        lang: 'env',
        filename: '.env',
        code: `CHUNK_MAX_CHARS=4000
CHUNK_OVERLAP_CHARS=300`,
      },
      { type: 'h2', text: '3. One client, many LLM providers' },
      {
        type: 'p',
        text: 'The most useful design decision was using the **Vercel AI SDK** as a single unified client. All provider-specific code lives in one file, `registry.ts`, which maps a provider name to a model instance. The rest of the app never imports Groq or Hugging Face directly, so switching providers is a one-line change in `.env`.',
      },
      {
        type: 'code',
        lang: 'env',
        filename: '.env',
        code: `# Fast cloud inference
LLM_PROVIDER=groq
GROQ_API_KEY=gsk_your_key
GROQ_MODEL=llama-3.3-70b-versatile

# or Hugging Face
# LLM_PROVIDER=huggingface
# HF_API_TOKEN=hf_your_token
# HF_MODEL=meta-llama/Llama-3.3-70B-Instruct`,
      },
      {
        type: 'code',
        lang: 'typescript',
        filename: 'src/llm/providers/registry.ts',
        code: `case 'groq': {
  const modelId = overrideModelId || config.llm.groq.model;
  const groq = createGroq({ apiKey: config.llm.groq.apiKey });
  return {
    model: groq(modelId),
    name: 'Groq',
    modelId,
    maxTokens: config.llm.groq.maxCompletionTokens,
    rateLimitDelayMs: 6000,
    retries: 2,
  };
}`,
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Cloud or local?',
        text: 'Groq gives ultra-fast responses (about 2 to 5 seconds per chunk) and Hugging Face has a generous free tier. For documents that must never leave your network, a local Qwen model served by Ollama can be added as another provider in the same registry file, because the rest of the pipeline is provider-agnostic. Confirm each provider data-retention policy before sending confidential documents to any cloud API.',
      },
      { type: 'h2', text: '4. Prompting and structured output' },
      {
        type: 'p',
        text: 'A `PromptEngine` builds a system prompt that tells the model exactly which fields to find, to return **only JSON**, and to use `null` instead of guessing. Each chunk gets its own prompt, and the response is parsed and checked against a **Zod schema** with 40+ pharmaceutical fields.',
      },
      {
        type: 'code',
        lang: 'typescript',
        filename: 'src/llm/schemas.ts',
        code: `import { z } from 'zod';

export const PackagingSchema = z.object({
  pack_type: z.array(z.string()).nullable(),
  pack_size: z.array(z.string()).nullable(),
  shelf_life: z.string().nullable(),
  storage_condition: z.string().nullable(),
});

export const ExtractionSchema = z.object({
  api_name: z.string().nullable(),
  product_name: z.string().nullable(),
  dosage_form: z.string().nullable(),
  strength: z.array(z.string()).nullable(),
  packaging_details: PackagingSchema,
});`,
      },
      { type: 'h2', text: '5. Making LLM output reliable' },
      {
        type: 'p',
        text: 'Models do not always behave. A production pipeline has to expect that and recover. PharmaLens includes several safety nets:',
      },
      {
        type: 'ul',
        items: [
          '**Rate-limit handling** — automatic retry with exponential backoff, plus an inter-chunk delay on free tiers.',
          '**Truncation recovery** — if the model runs out of tokens mid-JSON, the parser salvages the valid part instead of failing.',
          '**Wrapper unwrapping** — some models wrap the answer in an extra object, which is detected and flattened.',
          '**Result merging** — arrays from every chunk are concatenated and de-duplicated, so a vendor listed twice appears once.',
          '**Confidence scores** — each section gets a score from 0.0 to 1.0 so low-quality results can be sent for human review.',
        ],
      },
      { type: 'h2', text: '6. The output' },
      {
        type: 'p',
        text: 'Every document produces a JSON file with the source metadata, the extracted data, confidence scores and any validation warnings. This shape is already database-friendly.',
      },
      {
        type: 'code',
        lang: 'json',
        filename: 'Approval package_extracted_2026-12-15_1130.json',
        code: `{
  "source": {
    "fileName": "Approval package.docx",
    "provider": "Groq",
    "model": "llama-3.3-70b-versatile",
    "processingTimeMs": 18500
  },
  "success": true,
  "data": {
    "api_name": "Rifapentine",
    "product_name": "Rifapentine Dispersible Tablets 150 mg",
    "strength": ["150 mg"],
    "api_details": {
      "api_mfg_name": ["Pharmaceuticals Limited"],
      "current_dmf_cpq_cep_number": ["WHOAPI-375"]
    },
    "packaging_details": {
      "pack_type": ["Strip Pack"],
      "shelf_life": "24 Months"
    },
    "confidence": { "api_details": 0.8, "packaging_details": 0.85 }
  },
  "validations": []
}`,
      },
      { type: 'h2', text: '7. From JSON to a database' },
      {
        type: 'p',
        text: 'Digitising a document only pays off when the data is searchable. Because the output is already validated JSON, loading it is straightforward: store the whole object in a JSON column (PostgreSQL `jsonb` or MongoDB), and index the fields people filter on, such as product name, API name and DMF number.',
      },
      {
        type: 'code',
        lang: 'sql',
        filename: 'schema.sql',
        code: `CREATE TABLE extracted_documents (
  id          SERIAL PRIMARY KEY,
  file_name   TEXT NOT NULL,
  provider    TEXT,
  model       TEXT,
  data        JSONB NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_docs_api_name ON extracted_documents ((data->>'api_name'));

-- find every document for one API
SELECT file_name, data->>'product_name'
FROM extracted_documents
WHERE data->>'api_name' = 'Rifapentine';`,
      },
      { type: 'h2', text: '8. Beyond extraction: SOP summaries and search' },
      {
        type: 'p',
        text: 'Once the pipeline can read a document, the same building blocks unlock more features. A different prompt can **summarise an SOP** into purpose, scope, responsibilities and steps. A question such as "which products use this vendor?" becomes a plain database query. For free-text questions inside a long document, chunks can be embedded and searched semantically, so users get the exact passage instead of scrolling through 80 pages.',
      },
      { type: 'h2', text: 'Using it' },
      {
        type: 'p',
        text: 'PharmaLens ships as both a CLI and a REST API, so it works for one-off use and for integration into other systems.',
      },
      {
        type: 'code',
        lang: 'bash',
        filename: 'terminal',
        code: `npm run health                                   # check provider connectivity
npm run start -- extract --file ./samples/doc.pdf
npm run start -- extract --dir ./samples/ --concurrency 3

# REST API
npm run dev
curl -X POST http://localhost:3000/api/extract \\
  -H "Content-Type: application/json" \\
  -d '{"fileName": "Approval package.docx"}'`,
      },
      { type: 'h2', text: 'Lessons learned' },
      {
        type: 'ul',
        items: [
          '**Validate everything** — never trust raw LLM output; a schema catches problems early.',
          '**Chunk with care** — overlap and semantic splits made a bigger accuracy difference than switching models.',
          '**Isolate the provider** — one registry file kept the project flexible as models and free tiers changed.',
          '**Use arrays from the start** — pharma data is full of one-to-many relationships.',
          '**Keep a human in the loop** — confidence scores let reviewers focus on the doubtful 10 percent.',
        ],
      },
      {
        type: 'p',
        text: 'PharmaLens shows that useful AI integration is mostly good engineering around the model: clean inputs, strict outputs and graceful failure. The next steps are OCR for scanned files, a review UI and a database sink, and the architecture is ready for all three.',
      },
    ],
  },
];

export const getPost = (slug) => posts.find((p) => p.slug === slug);

export const readingMinutes = (post) => {
  const words = post.content
    .map((b) => (b.text ? b.text : b.items ? b.items.join(' ') : b.code || ''))
    .join(' ')
    .split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
};

export const formatDate = (iso) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
