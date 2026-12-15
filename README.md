# darkzin — portfolio (static site)

Plain HTML, CSS and vanilla JavaScript. No build step, no Node.js, no framework.

## Run locally
Serve the folder over HTTP (any static server), e.g.:

    python3 -m http.server 8000

then open http://localhost:8000. Opening `index.html` directly via `file://` works,
but browsers block reading image pixels there, so the dynamic accent colour (derived
from the two images) falls back to the default grey.

## Deploy
Upload the folder to any static host. Configure `404.html` as the not-found page
if your host supports it.

## Structure
    index.html        page markup
    404.html          not-found page
    css/style.css     site styles
    css/404.css       404 page styles
    js/main.js        footer year + dynamic accent colour
    assets/           images, favicon
    robots.txt

## Backend
Content and images come from Supabase; see SETUP.md. Admin dashboard: /admin/login/.
