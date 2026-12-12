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

### Cloudflare setup status (evening of 12/11/26)

The site is deployed on Cloudflare Pages and ready for the domain switch. The domain itself has **not** been switched: `mclayproperties.com` still uses the Wix nameservers and the live site is still the Wix one. This replaces the earlier note about the failed Worker deploy.

**Done and checked**

- **Pages project `aspen-square`**, in Miles's Cloudflare account (not Michael's). Connected to this repo, production branch `claude/mclay-properties-redesign-9nkat2`, framework preset None, no build command, output directory `/`. Live at `https://aspen-square.pages.dev`.
- **Checks on the `pages.dev` address:** home page, `/apply`, styles, scripts, `sitemap.xml`, `robots.txt` and all media return 200; the five old Wix addresses redirect (with and without a trailing slash); `/print/` files carry `X-Robots-Tag: noindex`; `/apply.html` redirects to `/apply`.
- **Video on iPhone:** the hero and Aerial Views videos play on an iPhone. Noted because `pages.dev` answers range requests with the whole file (200, not 206), which often breaks Safari. Re-test on an iPhone on the real domain after the switch.
- **Contact form:** `RESEND_API_KEY` (Secret) and `INQUIRY_TO` (Text) are set on the project. A real test inquiry sent through `/api/inquiry` arrived by email. `INQUIRY_TO` is currently Miles's own address, because Resend's shared sender only delivers to the Resend account's address.
- **Domain added to Cloudflare** (Free plan). Status: pending until the nameservers change. Assigned nameservers: `sloan.ns.cloudflare.com` and `trevor.ns.cloudflare.com`.
- **DNS records in the Cloudflare zone** (not in use until the switch):

  | Type | Name | Content | Proxy |
  | --- | --- | --- | --- |
  | A | `@` | `192.0.2.1` (placeholder so the redirect rule can answer) | Proxied |
  | CNAME | `www` | `aspen-square.pages.dev` | Proxied |
  | CNAME | `email` | `email.secureserver.net` | DNS only |
  | MX | `@` | `smtp.secureserver.net`, priority 0 | DNS only |
  | MX | `@` | `mailstore1.secureserver.net`, priority 10 | DNS only |

  Cloudflare's import also found three Wix A records, `www` → `cdn3.wixdns.net` and `m` → `www132.wixdns.net` (the old Wix mobile site). Those five were deleted from the Cloudflare copy. The import had `email` as Proxied; it was changed to DNS only.
- **Custom domain:** `www.mclayproperties.com` is attached to the Pages project through "CNAME setup" and shows "Inactive (Requires DNS setup)" until the switch. The bare domain is deliberately not attached; Pages only accepts it after the nameservers move, and the redirect rule covers it.
- **Redirect rule** "Redirect root to www" (Rules → Redirect Rules): wildcard pattern `http*://mclayproperties.com/*` → `https://www.mclayproperties.com/${2}`, 301, preserve query string on. The query string matters for the printed QR codes (`https://mclayproperties.com/?utm_source=sign&utm_medium=qr`). Deploy was being clicked as this note was written; confirm the rule is listed as active.
- **DNSSEC:** the domain has no DS record (checked in public DNS), so a nameserver change will not break resolution.

**Not confirmed**

- Whether the Wix dashboard's DNS list has records that neither the public lookups nor Cloudflare's import found (a TXT record, for example). Compare before switching.
- Whether the earlier `website-developer` Worker still exists. It is not in Miles's account; if it is in another account, delete it there.

**The switch**

1. Compare the table above with the full record list in the Wix dashboard and add anything missing to Cloudflare first.
2. At GoDaddy: My Products → Domains → `mclayproperties.com` → DNS → Nameservers → Change Nameservers → use your own, and replace `ns1.wix.com` / `ns2.wix.com` with the two Cloudflare nameservers above.
3. Leave the Wix site and subscription in place as the fallback for about two weeks.

Expect a few minutes of errors on `www` after the change spreads, while Cloudflare verifies the custom domain and issues its certificate. Cloudflare emails the account when the domain becomes active.

**After the switch, check**

- `https://www.mclayproperties.com/` loads the new site, and the Pages custom domain shows Active (use "Complete DNS setup" → "Check DNS records" on the Custom domains tab if it stays inactive).
- `http://mclayproperties.com/` and `https://mclayproperties.com/?utm_source=sign&utm_medium=qr` both land on `https://www.mclayproperties.com/` with the query string kept.
- `/photos`, `/property-layout`, `/commercial`, `/contact` and `/rental-application` redirect on the real domain.
- Email in both directions for the owner's address, and the `email.mclayproperties.com` webmail address.
- Video on an iPhone, and a real contact form submission.

**Still open after launch**

- **Resend sender.** Add `mclayproperties.com` in Resend, enter the DNS records it lists in Cloudflare, then set `INQUIRY_FROM` and change `INQUIRY_TO` to the leasing inbox. Until then inquiries reach Miles, who has to forward them.
- **Rental application.** `js/apply.js` still posts to FormSubmit with the temporary testing inbox. Switch `endpoint` to the leasing inbox when someone with access to that inbox can click FormSubmit's activation email; switching earlier loses applications.
- **SPF.** The domain has no SPF record. Add one that covers GoDaddy email and, once verified, Resend.
- **Vercel cleanup.** `www.mclayproperties.com` and `mclayproperties.com` are attached to the `mclay-properties` project in Miles's Vercel account from before the move to Cloudflare. Remove them there, and delete `api/inquiry.js` and `vercel.json` from this repo once Vercel is retired. The `mclay-properties.vercel.app` preview keeps working until then.
- **Account ownership.** The Cloudflare project and domain sit in Miles's personal account. Decide whether they move to an account the property owner holds.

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
