# GROVAQ website

Code for [grovaq.com](https://grovaq.com/): the Home, About, Services and Contact pages built in Elementor, plus their styles, animations, header, footer, contact form, favicon and scroll-to-top button.

The live site runs on WordPress at Hostinger. This repository is a backup and change history of its code; GitHub does not host or serve the site.

## What's here

| Folder | What it is | Where it lives on the server |
| --- | --- | --- |
| `grovaq-site/` | The **GROVAQ Site** WordPress plugin | `wp-content/plugins/grovaq-site/` |
| `grovaq-site/assets/` | Stylesheet, scripts, project screenshots and tool icons | same plugin folder |
| `grovaq-site/data/` | Starting content of the four pages and the footer (Elementor format), plus page titles and descriptions | same plugin folder |
| `sandbox/` | Two small add-ons: cache-busting for the stylesheet plus the Growth snapshot script, and the scroll-to-top button | `wp-content/novamira-sandbox/` |
| `brand/` | Logo and favicon files | not uploaded; for your own use |

## Restoring the site from this repo

1. Zip the `grovaq-site` folder and upload it in WordPress under **Plugins > Add New > Upload Plugin**, then activate it. Elementor and the Hello Elementor theme must be installed.
2. On activation the plugin creates the four pages as drafts, named "Home (new)", "About (new)" and so on, plus the footer template. Publish them, and set Home as the homepage under **Settings > Reading**.
3. Copy the two files in `sandbox/` into `wp-content/novamira-sandbox/` (or into `wp-content/mu-plugins/`).
4. Set `brand/grovaq-favicon-512.png` as the site icon under **Settings > General**.

## Notes

- The contact form emails briefs to hello@grovaq.com and keeps a private copy under **Project briefs** in WordPress.
- Edits made later in the Elementor editor live in the WordPress database, not in this repo. Export the pages again to keep the backup current.
