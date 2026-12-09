/**
 * Prefix a root-relative path ("/p-rex/") with the site's base path.
 * The base is "/" on the custom domain and "/<repo-name>" on a github.io project site.
 */
export const url = (path: string): string => import.meta.env.BASE_URL.replace(/\/$/, '') + path;
