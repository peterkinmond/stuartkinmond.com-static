# stuartkinmond.com (static site)

A simple static replacement for the old Drupal site, built with [Astro](https://astro.build). No database, no CMS: the build produces plain HTML/CSS/images that can be hosted anywhere (GitHub Pages, or plain Apache on iPage / ipowerweb).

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

## Publishing on GitHub Pages

`.github/workflows/deploy-pages.yml` builds the site and publishes it on every push to `main`.

### One-time setup
1. The repository must be **public** (Pages on private repos needs a paid GitHub plan).
2. On GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push to `main` (or run the workflow from the **Actions** tab). When it finishes, the site is at `https://<your-username>.github.io/stuartkinmond.com-static/`.

### Moving to stuartkinmond.com later
1. In `.github/workflows/deploy-pages.yml`, delete the `SITE_URL` and `BASE_PATH` lines under **Build**. The defaults in `astro.config.mjs` then target the root of `https://stuartkinmond.com`.
2. Add a file `public/CNAME` containing `stuartkinmond.com`.
3. In **Settings → Pages**, set the custom domain and tick **Enforce HTTPS** once the certificate is issued.
4. At the DNS provider, add four `A` records for the apex domain (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`) and a `CNAME` for `www` pointing to `<your-username>.github.io`. Leave the nameservers and any email (MX) records alone.
5. The old Drupal URL `/main²` is no longer redirected on GitHub Pages (that was an `.htaccess` rule). Add a small redirect page at `src/pages/main%C2%B2.astro` if it matters.

## Deploying to iPage (ipowerweb) instead

The finished site is the contents of `dist/`, which gets uploaded to the web root (`public_html` / `www`, whichever holds the current site). Build with the defaults (no `SITE_URL` / `BASE_PATH`), because the site then lives at the domain root.

### Manual upload
1. `npm run build`
2. In the iPage control panel, take a **backup/download of the existing site files** first.
3. Connect with an FTP/SFTP client (FileZilla, Cyberduck) using the FTP details from the iPage control panel.
4. In the web root, delete the old Drupal files (`includes/`, `modules/`, `sites/`, `themes/`, `misc/`, `*.php`, old `.htaccess`, …) but keep anything that isn't part of the site (for example email-related or `cgi-bin` folders).
5. Upload everything inside `dist/` (including the hidden `.htaccess` file) to the web root.
6. Open https://stuartkinmond.com and click through a few pages.

`public/.htaccess` handles the redirect from the old `/main²` URL, compression and caching on Apache. Once HTTPS is confirmed working, uncomment the HTTPS redirect at the bottom of that file.

### Upload from GitHub (manual trigger)
`.github/workflows/deploy-ipage.yml` builds the site and FTP-uploads `dist/`. It only runs when started by hand from the **Actions** tab. It needs these repository secrets (Settings → Secrets and variables → Actions):

- `FTP_SERVER` – FTP host name from the iPage control panel
- `FTP_USERNAME`
- `FTP_PASSWORD`
- `FTP_DIR` – remote web root, e.g. `/` or `/public_html/` (must end with a slash)

It only uploads and updates files; it never deletes anything else on the server. Do the cleanup of old Drupal files once by hand first.

## Old content scraper

`scripts/scrape.mjs` was used once to pull the content and original images from the old Drupal site (`npm run scrape`). It is not needed for normal editing, and re-running it would overwrite hand edits to `src/data/`.

## Notes

- Old URLs like `/p-rex` keep working: Apache and GitHub Pages both redirect them to `/p-rex/`.
- Internal links go through `src/lib/url.ts`, which adds the base path (`/stuartkinmond.com-static` on github.io, nothing on the custom domain). Use `url('/some-page/')` for any new root-relative link in `.astro` files.
- Images in `src/assets/` are the full-size originals. The build produces smaller WebP versions for the grid and a larger one for the lightbox.
