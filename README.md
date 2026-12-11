# McLay Properties — Aspen Square Apartments

A modern redesign of [mclayproperties.com](https://mclayproperties.com): a fast, single-page static site with no build step or dependencies. Host it anywhere (Netlify, Vercel, GitHub Pages, or any web server) by serving the repo root.

## Structure

```
index.html        — the entire site (all sections)
css/styles.css    — design system + all styling
js/main.js        — scroll reveals, counters, mobile nav, parallax, contact form
api/inquiry.js    — Vercel Function that emails contact form inquiries (see Contact form)
functions/api/inquiry.js — the same function for Cloudflare Pages (see Hosting)
vercel.json       — redirects from the old site's page addresses (Vercel)
_redirects, _headers — the same redirects and headers for Cloudflare Pages
sitemap.xml, robots.txt — for search engines
```

## Sections

Hero · Intro · Amenities · **Aerial Views (drone)** · Now Leasing · Floor Plans · Gallery · Neighborhood · Contact

## Hero drone video

The hero background is real drone footage (`media/hero-drone.webm` + `media/hero-drone.mp4`, muted auto-playing loop, ~5 MB each) compressed from "Aspen Square Overhead Fly Through - Home Page.MP4". `img/hero-poster.jpg` shows while it loads and `img/hero.jpg` is the static fallback. To swap the clip, re-encode with ffmpeg (scale to 1280px, strip audio, `-movflags +faststart` for the mp4) and replace both files.

## Aerial Views section

Three drone flights live in the Aerial Views section (`#aerial`) with a tab selector: Community Overhead, Kiwanis Park Flyover, and Kiwanis Park to Aspen Square. Files are `media/aerial-*.mp4` (1280p, muted, streaming-optimized) with poster frames in `img/aerial/`. To add or swap a flight, add the compressed MP4 + poster and a matching `.aerial__tab` button in `index.html` (`data-video` / `data-poster`).


## Photography

All photos in `img/` are the real property images from the current mclayproperties.com (exterior/sign, living room, laundry room, garages, the two-bedroom furniture plan, the community site map, and the annotated aerial area map). To swap any of them, replace the file in `img/` keeping the same name, or update the URLs in `css/styles.css` (`.hero__media`, `.gallery__img--1` through `--5`, `.hood__media`, `.tour__media`) and `index.html` (`img/floor-plan.jpg`).

## Adding the Zillow 3D Home virtual tour

The Floor Plans section ends with a "Walk Through in 360°" block whose button opens a lightbox. Until a tour link is configured, the lightbox shows a "coming soon" message.

1. Capture the unit with the free [Zillow 3D Home app](https://www.zillow.com/z/3d-home/) and publish the tour.
2. Copy the tour's share link (looks like `https://www.zillow.com/view-3d-home/XXXXXXXX/`).
3. In `index.html`, find `id="tour"` and paste the link into the empty `data-tour-url=""` attribute.

The lightbox then loads the tour in an embedded frame the first time it's opened.

## Contact form

The "Send Inquiry" form posts to `/api/inquiry` (`api/inquiry.js` on Vercel, `functions/api/inquiry.js` on Cloudflare Pages), which emails the leasing inbox through [Resend](https://resend.com). It has no dependencies and needs these environment variables in Vercel (Project → Settings → Environment Variables; redeploy after changing them):

| Variable | Required | Purpose |
| --- | --- | --- |
| `RESEND_API_KEY` | yes | Resend API key. Secret: keep it out of the repo and the page. |
| `INQUIRY_TO` | yes | Inbox that receives inquiries. Comma-separate for several. |
| `INQUIRY_FROM` | no | Sender, e.g. `Aspen Square Website <website@mclayproperties.com>`. Needs the domain verified in Resend; leave unset until then to use Resend's shared test sender, which only delivers to the Resend account's own address. |

Until the two required variables exist, or on a host with no function, the form falls back to opening the visitor's email app (`mailto:`), so the page works as a plain static site too. If a send fails, the visitor is told to call or email instead, and the reason is written to the Vercel function logs. A hidden field (`trap`) and a per-visitor limit of 5 sends per 10 minutes cut down on bot submissions. The fallback address and phone number are at the top of the contact form block in `js/main.js`.

## Hosting

The repo deploys unchanged to either Vercel or Cloudflare Pages; each host reads its own files and serves the other's as inert static files.

| | Vercel | Cloudflare Pages |
| --- | --- | --- |
| Contact form function | `api/inquiry.js` | `functions/api/inquiry.js` |
| Old-address redirects | `vercel.json` | `_redirects` |
| `noindex` on `/print/` | `vercel.json` | `_headers` |
| Function settings | Environment Variables | Variables and Secrets |

On Cloudflare Pages: connect the GitHub repo, use no build command, and publish the repository root. Add `RESEND_API_KEY` (as a secret) and `INQUIRY_TO` under the project's Variables and Secrets, then redeploy. Pages serves `apply.html` at `/apply` and redirects the `.html` address to it.

The two function files and the two redirect lists are deliberate duplicates. Change both while both hosts are in use, and delete the unused host's files once the move is final.

### Cloudflare setup status (12/11/26)

Not deployed on Cloudflare yet. Read this before continuing.

**What happened.** The first attempt created a Cloudflare *Worker* named `website-developer`, not a *Pages* project. Its build cloned this repo and branch correctly, then `npx wrangler deploy` (wrangler 4.173.1) stopped with:

> This project has a `functions` directory and static files in its root, which looks like a Cloudflare Pages project using Pages Functions. Automatic configuration cannot migrate Pages Functions to Workers yet, and deploying the project root as static assets would leave the Functions undeployed.

Nothing from this repo is live on that Worker. Its only "Ready" versions are the empty starter Worker plus two variables added in the dashboard. `RESEND_API_KEY` was entered there as a plain variable, not a secret.

**Next steps (dashboard, no repo change needed).**

1. Create a new project as **Pages**: Workers & Pages → Create → the "Looking to deploy Pages? Get started" link → import this repo, production branch `claude/mclay-properties-redesign-9nkat2`, framework preset None, no build command, output directory `/`.
2. On the new project add `RESEND_API_KEY` as a **Secret** and `INQUIRY_TO` as plain text, then redeploy.
3. On the `pages.dev` address check: home page and hero video load; `/photos`, `/property-layout`, `/commercial`, `/contact` and `/rental-application` redirect; `/apply` loads; `/print/` files carry `X-Robots-Tag: noindex`; a real contact form submission arrives by email.
4. Delete the `website-developer` Worker so only one project exists.

The alternative, converting the repo to a Worker with a Wrangler configuration file and a rewritten function, was not chosen. Say so here if that changes.

**Open items for the domain switch.**

- **Nameservers.** Pages serves the bare domain (`mclayproperties.com`) only when the domain's nameservers are Cloudflare's. Switch day is therefore Wix → Cloudflare nameservers; registration and email stay at GoDaddy. Verified in public DNS on 12/11/26: nameservers `ns1/ns2.wix.com`; MX `smtp.secureserver.net` (priority 0) and `mailstore1.secureserver.net` (priority 10); CNAME `email` → `email.secureserver.net`; no TXT (SPF) record found. Enter the MX and `email` records in Cloudflare as DNS only before changing nameservers, and compare against the full record list in the Wix dashboard first.
- **Bare domain → www.** Vercel did this redirect itself; Pages does not. Add a redirect rule in Cloudflare, since the canonical tag names the `www` address.
- **Resend sender.** The shared test sender delivers only to the Resend account's own address. Verify `mclayproperties.com` in Resend (adds DNS records) and set `INQUIRY_FROM` before launch.
- **Rental application.** `js/apply.js` still posts to FormSubmit with a temporary testing inbox. Switch `endpoint` to the leasing inbox at launch and activate it from that inbox.
- **Account ownership.** The Cloudflare project is in a personal account for now. Decide whether it moves to an account the property owner holds before the custom domain is attached.
- **File sizes.** 56 files, largest 9.9 MB (`media/aerial-sign-ascent.mp4`); Pages allows 25 MB per file.

## Search and the old site's addresses

The site's real address is `https://www.mclayproperties.com/` (the bare domain redirects to it in Vercel). `index.html` carries the canonical tag, `og:url` and structured-data URL; `sitemap.xml` lists the one indexable page and `robots.txt` points to it. `apply.html` is deliberately `noindex` and left out of the sitemap.

`vercel.json` (and `_redirects` on Cloudflare Pages) permanently redirects the old Wix pages so existing links and search results keep working:

| Old address | Goes to |
| --- | --- |
| `/photos` | `/#gallery` |
| `/property-layout` | `/#floorplans` |
| `/commercial` (the old Directions page) | `/#neighborhood` |
| `/contact` | `/#contact` |
| `/rental-application` | `/apply.html` |

It also marks everything under `/print/` as `noindex`, since those are handouts, not pages.

## Content notes

- Address: 2605 N. Pontiac Dr., Janesville, WI
- Phone: 608-774-8718
- Tagline retained from the original site: "Condo living without the maintenance fees."
