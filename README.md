# Araliya Jewellers

A bespoke jewellery website with a searchable catalogue, gemstone and bridal guides, a portfolio, a Journal and two interactive 3D jewellery designers. The site uses plain HTML, CSS and JavaScript.

## Repository layout

| Path | Purpose |
| --- | --- |
| `site/` | Website pages and assets. Upload its contents to your Hostinger document root. |
| `site/assets/js/config.js` | Public website settings, including the domain, business WhatsApp number and form endpoint URL. |
| `site/assets/js/portfolio-data.js` | Portfolio projects. |
| `site/assets/js/blog-data.js` | Journal posts. |
| `endpoint/araliya-worker.js` | JavaScript endpoint for quote requests, consultations and optional newsletter signup. |
| `tools/` | Optional domain setup and content maintenance tools. |
| [HOSTINGER-SETUP.md](HOSTINGER-SETUP.md) | Hosting, SMTP and launch instructions. |

## Put this project on GitHub

1. Extract the ZIP and open a terminal in the folder that contains this README.
2. On GitHub, create a new private repository named `araliya-jewellers`. Leave it empty so it can accept the files in this package.
3. Replace `YOUR-USERNAME` with your GitHub username, then run these commands.

```sh
git init -b main
git add .
git commit -m "Add Araliya Jewellers website"
git remote add origin https://github.com/YOUR-USERNAME/araliya-jewellers.git
git push -u origin main
```

## View the website through GitHub Pages

1. In the repository, open **Settings → Pages** and choose **GitHub Actions** as the source.
2. Under **Actions**, open **Publish Araliya on GitHub Pages**, choose **Run workflow**, and select `main`.
3. When the run succeeds, open the site address shown under **Settings → Pages**. Use the same workflow after editing catalogue, portfolio or Journal data.

GitHub Pages serves the website from `site/`. The workflow prepares the public page URLs and sitemap for your specific GitHub Pages address. The repository file viewer shows source files. Opening an extracted HTML file directly can show its styling, but the interactive catalogue, 3D tools and forms require a web address.

Use a separate deployed endpoint for live form submissions on GitHub Pages. Set its absolute HTTPS URL in `site/assets/js/config.js` under `apiBase` and allow the GitHub Pages origin in the Worker settings. The [Hostinger guide](HOSTINGER-SETUP.md) explains the SMTP setup.

For Hostinger, upload the contents of `site/` directly. The upload requires no Node.js or package installation.

## Before going live

Set the real website address and public business contact details. The design and workshop photographs in the package are illustrative concepts. Test delivery with the included endpoint and your Hostinger Email mailbox before accepting customer inquiries. Keep SMTP passwords and service keys in the endpoint provider's secret settings.
