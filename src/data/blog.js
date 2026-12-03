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
