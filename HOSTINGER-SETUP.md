# Araliya Jewellers on Hostinger

The website is ready to upload as plain HTML, CSS and JavaScript. The archive also includes a JavaScript email endpoint for a Cloudflare Worker. You can set it up in a web dashboard. The upload does not need Node.js, npm, a framework, a compiler or a server process on Hostinger.

## 1. Set your domain and business details

1. Extract the project ZIP. In desktop Chrome or Edge, open `tools/prepare-domain.html`. Enter your public HTTPS domain and choose the extracted `site` folder. This writes absolute URLs into page metadata and creates the XML sitemap. If your browser blocks the local folder picker, use the optional SEO routes in step 4 or run `node tools/render-site.mjs` on a developer computer after setting `siteUrl`. Node is optional and is never needed on Hostinger.
2. Edit `site/assets/js/config.js`. Enter Araliya’s public WhatsApp number in international format using digits only and enter its public business email address. If desired, set the display currency and budget bands. Keep the SMTP password and service keys out of this file.
3. Review the catalogue, portfolio and Our Story copy against business records. The included photographs are original AI-generated design and workshop concepts. Replace those with approved Araliya images when available. Use actual client details, endorsements and workshop history only after approval. Keep concept labels on illustrative entries.

## 2. Upload the website

In Hostinger hPanel, open your website’s File Manager and go to `public_html`. Upload the **contents of `site/`**, including the `assets` folder, the page directories and `.htaccess`. If you upload a ZIP instead, extract it so `public_html/index.html` sits directly at the document root. Confirm the site is available over HTTPS. [Hostinger File Manager](https://www.hostinger.com/support/4548688-basic-actions-in-the-file-manager-in-hostinger/)

## 3. Connect quote and consultation email

The browser submits an HTTPS request. The server validates the fields, runs spam checks, prepares the attachments and sends the email through SMTP. Deploy `endpoint/araliya-worker.js` as a Cloudflare Worker from **Workers & Pages → Create application → Create Worker**. Open the Worker editor, paste the included JavaScript module and deploy it. Give the Worker a production route or custom domain. [Cloudflare dashboard setup](https://developers.cloudflare.com/learning-paths/workers/get-started/first-worker/)

Set these Variables and Secrets on the Worker:

| Setting | Value |
| --- | --- |
| `PUBLIC_SITE_URL` | The public HTTPS origin, e.g. `https://www.yourdomain.com` |
| `EXTRA_ORIGINS` | Optional comma-separated HTTPS origins if the forms are also served on another authorised hostname |
| `SMTP_HOST` | `smtp.hostinger.com` for Hostinger Email |
| SMTP port and encryption | `465` with TLS from connection start. These are set in the endpoint source. |
| `SMTP_USER` | Full Hostinger mailbox address used to send |
| `SMTP_PASSWORD` | Mailbox password. Add as a Worker secret. |
| `INQUIRY_TO` | Araliya mailbox that should receive inquiries |
| `TURNSTILE_SECRET` | Optional Cloudflare Turnstile secret. Pair it with the public `turnstileSiteKey` in `config.js`. |

As an example, if the Worker is reachable at `https://forms.yourdomain.com`, set `apiBase` in `site/assets/js/config.js` to `https://forms.yourdomain.com/api/araliya`. If a Worker route on the website’s hostname handles `/api/araliya/*`, leave `apiBase` as `/api/araliya`. The API checks requests against the configured website origins. The endpoint includes a honeypot, submission timing check, attachment checks and basic per-location request limiting. For production traffic, enable Turnstile and attach a Worker rate-limiting binding named `INQUIRY_RATE` (for example seven requests per 60 seconds). [Hostinger Email settings](https://www.hostinger.com/support/1575756-how-to-get-email-account-configuration-details-for-hostinger-email/) · [Cloudflare rate limiting](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)

After upload, send a quote with a small test image and request a test consultation. Confirm both emails arrive, the inspiration image is attached, and Reply-To points to the address entered in the form. Review the public Privacy Policy against your actual use of providers and retention practices.

For newsletter subscriptions, set `BREVO_KEY` as a Worker secret and set `BREVO_LIST` and `BREVO_DOI_TEMPLATE` to the numeric list and double-opt-in template IDs. Then set `newsletterEnabled: true` and check that the confirmation email arrives. [Brevo double opt-in endpoint](https://developers.brevo.com/reference/create-doi-contact)

## 4. Keep future entries shareable and indexable

The initial pages include HTML content and individual page metadata. The portfolio and Journal each read a single JavaScript data file, and Hostinger’s `.htaccess` lets new entries open directly under their own human-readable URLs. To have future entries’ HTML, social cards and the XML sitemap refresh automatically from those same data files for visitors and crawlers:

1. In Cloudflare, set up an HTTPS origin hostname that serves the same `site/` files from Hostinger, e.g. `web-origin.yourdomain.com`. Set `ORIGIN_BASE` on the Worker to that separate origin. Use an origin hostname covered by a valid certificate and outside the Worker’s routes.
2. Route the website’s `/portfolio/*`, `/journal/*`, `/jewellery/*` and `/sitemap.xml` to the same Worker. It reads the current data, renders page-specific metadata and serves the sitemap. The static implementation remains available on the Hostinger origin.
3. Check a newly added article or project by opening its direct URL and viewing its page source. Check `/sitemap.xml`. If you use static-only hosting, the public site will display added items from the data files and the optional maintainer script can refresh crawler-ready files before upload.

## Project structure

| Path | Purpose |
| --- | --- |
| `site/` | Upload the contents of this folder to Hostinger |
| `site/assets/css/site.css` | Styles, responsive layouts, accessible focus and reduced-motion rules |
| `site/assets/js/portfolio-data.js` | All portfolio projects |
| `site/assets/js/blog-data.js` | All Journal posts |
| `site/assets/js/catalogue-data.js` | Jewellery design catalogue |
| `site/assets/js/gemstones-data.js` | Gemstone profiles and birthstones |
| `site/assets/js/jewel-3d.js` | WebGL and software 3D renderer |
| `site/assets/js/config.js` | Public contact, delivery and display settings |
| `site/assets/images/` and `site/assets/fonts/` | Optimised concept imagery, motion studies and licensed webfonts |
| `endpoint/araliya-worker.js` | Private SMTP and newsletter endpoint with optional on-request SEO rendering |
| `tools/` | Local domain setup and optional maintainer HTML rendering utility |

For a new commission, edit only `portfolio-data.js` and add its images if necessary. For a new article, edit only `blog-data.js` and add the featured image if necessary. Copy an existing record to preserve the fields. Use a unique lowercase slug with hyphens and put paired image sizes under `assets/images/` as `image-key-480.webp` and `image-key-840.webp`. Upload the edited file and any new images. The dedicated SEO routes keep the pages and sitemap current from the source files.

The 3D studio is a concept design aid. It shows material, stone and setting choices, and supports turning and zooming with a pointer or keyboard. Download a PNG preview, save the design brief or copy a design link. Engraving and budget stay out of links and can be included with the inquiry. Final dimensions, feasibility, gemstones and prices are agreed in consultation.
