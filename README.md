# stuartkinmond.com (static site)

A simple static replacement for the old Drupal site, built with [Astro](https://astro.build). No database, no CMS: the build produces plain HTML/CSS/images that can be hosted anywhere (currently iPage / ipowerweb, plain Apache).

## Day-to-day editing

All content lives in `src/data/` and `src/assets/`:

| What | Where |
|---|---|
| Menu (groups and order) | `src/data/nav.json` |
| A gallery (series of artworks) | `src/data/galleries/<slug>.json` + images in `src/assets/galleries/<slug>/` |
| A text page (bio, exhibitions, reviews) | `src/data/pages/<slug>.json` |

### Add or change a work in a gallery
1. Put the image file in `src/assets/galleries/<slug>/` (any size; the build resizes it).
2. Add an entry to that gallery's JSON `images` list. Order in the list is the order on the page:
   ```json
   { "file": "my-painting.jpg", "title": "My Painting", "size": "24\" × 30\"" }
   ```
   `size` can be `null` if you don't want to show one.

### Edit page text
Change `bodyHtml` in the gallery or page JSON. It is plain HTML (`<p>`, `<strong>`, `<a href>`, `<ul>`).

### Add a whole new gallery
1. Create `src/data/galleries/<new-slug>.json`, copying an existing one and changing `slug`, `title`, `displayTitle`, `group` and `images`.
2. Create the folder `src/assets/galleries/<new-slug>/` and add the images.
3. Add `{ "title": "...", "slug": "<new-slug>", "legacy": "", "kind": "gallery" }` to the right group in `src/data/nav.json`.

## Running it locally

Requires Node 22 or newer.

```bash
npm install
npm run dev      # http://localhost:4321, live reload
npm run build    # writes the finished site to dist/
npm run preview  # serves dist/ locally
```

## Deploying to iPage (ipowerweb)

The finished site is the contents of `dist/`, which gets uploaded to the web root (`public_html` / `www`, whichever holds the current site).

### Manual upload (works today)
1. `npm run build`
2. In the iPage control panel, take a **backup/download of the existing site files** first.
3. Connect with an FTP/SFTP client (FileZilla, Cyberduck) using the FTP details from the iPage control panel.
4. In the web root, delete the old Drupal files (`includes/`, `modules/`, `sites/`, `themes/`, `misc/`, `*.php`, old `.htaccess`, …) but keep anything that isn't part of the site (for example email-related or `cgi-bin` folders).
5. Upload everything inside `dist/` (including the hidden `.htaccess` file) to the web root.
6. Open https://stuartkinmond.com and click through a few pages.

`public/.htaccess` handles the redirect from the old `/main²` URL, compression and caching. Once HTTPS is confirmed working, uncomment the HTTPS redirect at the bottom of that file.

### Automatic deploy on push (optional)
`.github/workflows/deploy.yml` builds the site and FTP-uploads `dist/` on every push to `main`. To turn it on, add these repository secrets on GitHub (Settings → Secrets and variables → Actions):

- `FTP_SERVER` – FTP host name from the iPage control panel
- `FTP_USERNAME`
- `FTP_PASSWORD`
- `FTP_DIR` – remote web root, e.g. `/` or `/public_html/` (must end with a slash)

Do the manual cleanup of the old Drupal files once first (step 4 above); the workflow only uploads and updates files, it never deletes anything else on the server.

## Old content scraper

`scripts/scrape.mjs` was used once to pull the content and original images from the old Drupal site (`npm run scrape`). It is not needed for normal editing, and re-running it would overwrite hand edits to `src/data/`.

## Notes

- Old URLs like `/p-rex` keep working: Apache redirects them to `/p-rex/`.
- Images in `src/assets/` are the full-size originals. The build produces smaller WebP versions for the grid and a larger one for the lightbox.
