import type { ImageMetadata } from 'astro';
import navData from '../data/nav.json';

export interface GalleryImage {
  file: string;
  title: string;
  size: string | null;
}
export interface Gallery {
  slug: string;
  title: string;
  displayTitle: string;
  group: string;
  bodyHtml: string;
  images: GalleryImage[];
}
export interface TextPage {
  slug: string;
  title: string;
  displayTitle: string;
  group: string;
  bodyHtml: string;
  images: { file: string; alt: string }[];
}
export interface NavGroup {
  group: string;
  pages: { title: string; slug: string; legacy: string; kind: 'gallery' | 'page' }[];
}

export const nav = navData as NavGroup[];

const galleryModules = import.meta.glob<Gallery>('../data/galleries/*.json', { eager: true, import: 'default' });
const pageModules = import.meta.glob<TextPage>('../data/pages/*.json', { eager: true, import: 'default' });
const imageModules = import.meta.glob<ImageMetadata>('../assets/**/*.{jpg,jpeg,png,gif,webp}', {
  eager: true,
  import: 'default',
});

export const galleries = Object.values(galleryModules);
export const textPages = Object.values(pageModules);

export function imageFor(kind: 'galleries' | 'pages', slug: string, file: string): ImageMetadata {
  const img = imageModules[`../assets/${kind}/${slug}/${file}`];
  if (!img) throw new Error(`Missing image: src/assets/${kind}/${slug}/${file}`);
  return img;
}

export const coverFor = (g: Gallery) => imageFor('galleries', g.slug, g.images[0].file);

export const EMAIL = 'stuartkinmond@gmail.com';
export const INSTAGRAM = 'https://instagram.com/stuartduart';
