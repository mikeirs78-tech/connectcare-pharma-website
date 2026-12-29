import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const requestedOrigin = process.argv[2] || process.env.SITE_URL;
if (!requestedOrigin) {
  console.error('Supply the deployed HTTPS website URL, for example: node scripts/generate-sitemap.mjs https://your-domain.example/');
  process.exitCode = 1;
} else {
  const base = new URL(requestedOrigin);
  if (base.protocol !== 'https:') throw new Error('The deployed website URL must use HTTPS.');
  if (!base.pathname.endsWith('/')) base.pathname += '/';
  const pages = ['index.html', 'products.html', 'api-products.html', 'global-markets.html', 'resins.html', 'product-directory.html'];
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'products', '.generated-product-pages.json'), 'utf8'));
  const indexableProductPages = manifest.map(file => `products/${file}`).filter(relativePath => {
    const html = fs.readFileSync(path.join(root, relativePath), 'utf8');
    return !/<meta name="robots" content="noindex,follow">/.test(html);
  });
  pages.push(...indexableProductPages);
  const uniquePages = [...new Set(pages)].filter(relativePath => fs.existsSync(path.join(root, relativePath)));
  const absoluteUrls = uniquePages.map(relativePath => new URL(relativePath, base).href);
  const xmlEscape = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    absoluteUrls.map(url => `  <url><loc>${xmlEscape(url)}</loc></url>`).join('\n') +
    '\n</urlset>\n';
  fs.writeFileSync(path.join(root, 'sitemap.xml'), sitemap);
  fs.writeFileSync(path.join(root, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap.xml', base).href}\n`);

  for (const relativePath of [...pages.slice(0, 6), ...indexableProductPages]) {
    const filePath = path.join(root, relativePath);
    if (!fs.existsSync(filePath)) continue;
    const pageUrl = xmlEscape(new URL(relativePath, base).href);
    let html = fs.readFileSync(filePath, 'utf8');
    html = html.replace(/<link rel="canonical" href="[^"]*">/g, '').replace(/<meta property="og:url" content="[^"]*">/g, '');
    html = html.replace('</head>', `<link rel="canonical" href="${pageUrl}"><meta property="og:url" content="${pageUrl}"></head>`);
    fs.writeFileSync(filePath, html);
  }
  console.log(`Wrote sitemap and canonical URLs for ${absoluteUrls.length} indexable pages using ${base.href}`);
}
