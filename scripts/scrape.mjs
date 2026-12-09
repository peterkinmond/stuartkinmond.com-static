// One-off scraper: pulls content and original images from the old Drupal site.
// Usage: npm run scrape
// Writes:
//   src/data/nav.json                    – menu groups and pages
//   src/data/galleries/<slug>.json       – gallery pages
//   src/data/pages/<slug>.json           – text pages
//   src/assets/<galleries|pages>/<slug>/ – original image files
import * as cheerio from 'cheerio';
import { mkdir, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ORIGIN = 'https://stuartkinmond.com';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Old slugs that need cleaning up (the "²" in Main² is awkward in URLs).
const SLUG_OVERRIDES = { 'main²': 'main2' };

const slugify = (s) =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'image';

async function getHtml(p) {
  const res = await fetch(new URL(p, ORIGIN));
  if (!res.ok) throw new Error(`${p}: HTTP ${res.status}`);
  return res.text();
}

async function exists(f) {
  try {
    await access(f);
    return true;
  } catch {
    return false;
  }
}

// "https://.../styles/juicebox_medium/public/foo.jpg?itok=x" -> original URL
function originalUrl(src) {
  const u = new URL(src, ORIGIN);
  u.search = '';
  u.pathname = u.pathname.replace(/\/styles\/[^/]+\/public\//, '/');
  return u.toString();
}

async function download(url, dest) {
  if (await exists(dest)) return;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, Buffer.from(await res.arrayBuffer()));
}

async function pool(items, size, fn) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (queue.length) await fn(queue.shift());
    }),
  );
}

// "green waterfall (19" x 28")" or `Invitation, 36" x 30"` -> { title, size }
function parseCaption(raw) {
  // Drupal double-escapes the title attribute (&amp;quot;), so decode once more.
  const decoded = cheerio.load(`<p>${raw}</p>`)('p').text();
  const text = decoded.replace(/\s+/g, ' ').trim();
  const Q = '["”“″\']';
  const m = text.match(new RegExp(`^(.*?)[\\s,]*\\(?\\s*(\\d+(?:\\.\\d+)?\\s*${Q}?\\s*[x×]\\s*\\d+(?:\\.\\d+)?\\s*${Q}?)\\s*\\)?$`, 'i'));
  if (m && m[1]) {
    const [a, b] = m[2].match(/\d+(?:\.\d+)?/g);
    return { title: m[1].trim(), size: `${a}" × ${b}"` };
  }
  return { title: text, size: null };
}

const writeJson = async (rel, data) => {
  const f = path.join(ROOT, rel);
  await mkdir(path.dirname(f), { recursive: true });
  await writeFile(f, JSON.stringify(data, null, 2) + '\n');
};

// ---- 1. Navigation from the home page accordion --------------------------
const home = cheerio.load(await getHtml('/'));
const nav = [];
home('#columns h3.accordion-header').each((_, h) => {
  const group = home(h).text().trim();
  const links = home(h).next().find('a');
  nav.push({
    group,
    pages: links
      .map((_, a) => {
        const href = decodeURIComponent(home(a).attr('href')).replace(/^\//, '');
        return {
          title: home(a).text().trim(),
          legacy: href,
          slug: SLUG_OVERRIDES[href] ?? slugify(href),
        };
      })
      .get(),
  });
});

// ---- 2. Each page ----------------------------------------------------------
const downloads = [];
const failures = [];

for (const g of nav) {
  for (const p of g.pages) {
    const $ = cheerio.load(await getHtml('/' + encodeURIComponent(p.legacy)));
    const displayTitle = $('.field-name-field-display-title .field-item').first().text().trim() || p.title;
    const bodyEl = $('.field-name-body .field-item').first();
    // Gallery images live inside <noscript>, which the parser leaves as raw text.
    const $nos = cheerio.load($('.juicebox-container noscript').first().text() || '');
    const galleryImgs = $nos('.jb-image img').toArray();

    if (galleryImgs.length) {
      p.kind = 'gallery';
      const used = new Set();
      const images = galleryImgs.map((img, i) => {
        const url = originalUrl($nos(img).attr('src'));
        const ext = path.extname(new URL(url).pathname).toLowerCase() || '.jpg';
        const { title, size } = parseCaption($nos(img).attr('title') || '');
        let file = `${String(i + 1).padStart(2, '0')}-${slugify(title)}${ext}`;
        while (used.has(file)) file = file.replace(ext, `-b${ext}`);
        used.add(file);
        downloads.push({ url, dest: path.join(ROOT, 'src/assets/galleries', p.slug, file) });
        return { file, title, size };
      });
      await writeJson(`src/data/galleries/${p.slug}.json`, {
        slug: p.slug,
        title: p.title,
        displayTitle,
        group: g.group,
        bodyHtml: bodyEl.html()?.trim() ?? '',
        images,
      });
    } else {
      p.kind = 'page';
      // Pull content images (e.g. the "Conversation" artwork on Reviews) out of the body.
      const images = [];
      $('.node-content img').each((_, img) => {
        const src = $(img).attr('src');
        if (!src || /wordmark|instagram/.test(src)) return;
        const url = originalUrl(src);
        const file = slugify(path.basename(new URL(url).pathname, path.extname(url))) + path.extname(url).toLowerCase();
        downloads.push({ url, dest: path.join(ROOT, 'src/assets/pages', p.slug, file) });
        images.push({ file, alt: $(img).attr('alt') || '' });
        $(img).remove();
      });
      await writeJson(`src/data/pages/${p.slug}.json`, {
        slug: p.slug,
        title: p.title,
        displayTitle,
        group: g.group,
        bodyHtml: bodyEl.html()?.trim() ?? '',
        images,
      });
    }
    console.log(`${g.group} / ${p.title}: ${p.kind}`);
  }
}

await writeJson('src/data/nav.json', nav);

// ---- 3. Download images -----------------------------------------------------
console.log(`Downloading ${downloads.length} images…`);
await pool(downloads, 6, async (d) => {
  try {
    await download(d.url, d.dest);
  } catch (e) {
    failures.push(e.message);
  }
});
console.log(failures.length ? `Failed:\n${failures.join('\n')}` : 'All images downloaded.');
