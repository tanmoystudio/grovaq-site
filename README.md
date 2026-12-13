# GROVAQ website

Code for [grovaq.com](https://grovaq.com/): the Home, About, Services and Contact pages built in Elementor, plus their styles, animations, header, footer, contact form, favicon and scroll-to-top button.

The main site runs on WordPress at Hostinger. This repository keeps a backup and change history of its code, and a static copy of the four pages in `static/` that Vercel serves at grovaq-site.vercel.app.

## What's here

| Folder | What it is | Where it lives on the server |
| --- | --- | --- |
| `grovaq-site/` | The **GROVAQ Site** WordPress plugin | `wp-content/plugins/grovaq-site/` |
| `grovaq-site/assets/` | Stylesheet, scripts, project screenshots and tool icons | same plugin folder |
| `grovaq-site/data/` | Starting content of the four pages and the footer (Elementor format), plus page titles and descriptions | same plugin folder |
| `sandbox/` | Small add-ons: cache-busting plus the Growth snapshot script, the scroll-to-top button, and permission for the Vercel copy's contact form | `wp-content/novamira-sandbox/` |
| `brand/` | Logo and favicon files | not uploaded; for your own use |
| `static/` | The static copy served by Vercel (generated; don't edit by hand) | Vercel |
| `tools/build_static.py` | Rebuilds `static/` from the plugin | |
| `vercel.json` | Vercel settings: serve `static/` with no build step | Vercel |

## The Vercel copy

- Every push to `main` redeploys it automatically once the repo is connected in Vercel.
- Each page has a canonical link to its grovaq.com address, so search engines treat grovaq.com as the main site.
- Its contact form posts to grovaq.com, so briefs still go to hello@grovaq.com and **Project briefs**. grovaq.com only accepts briefs from `https://grovaq-site.vercel.app`; if Vercel gives the project a different address, add it to the list in `sandbox/grovaq-vercel-form.php` and update the file on the server.
- After changing anything in `grovaq-site/`, run `python3 tools/build_static.py`, then commit and push.

## Restoring the site from this repo

1. Zip the `grovaq-site` folder and upload it in WordPress under **Plugins > Add New > Upload Plugin**, then activate it. Elementor and the Hello Elementor theme must be installed.
2. On activation the plugin creates the four pages as drafts, named "Home (new)", "About (new)" and so on, plus the footer template. Publish them, and set Home as the homepage under **Settings > Reading**.
3. Copy the two files in `sandbox/` into `wp-content/novamira-sandbox/` (or into `wp-content/mu-plugins/`).
4. Set `brand/grovaq-favicon-512.png` as the site icon under **Settings > General**.

## Notes

- The contact form emails briefs to hello@grovaq.com and keeps a private copy under **Project briefs** in WordPress.
- Edits made later in the Elementor editor live in the WordPress database, not in this repo. Export the pages again to keep the backup current.
