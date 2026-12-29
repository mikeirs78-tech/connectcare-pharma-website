import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'catalogue-data.js'), 'utf8');
const json = source.slice(source.indexOf('=') + 1).trim().replace(/;\s*$/, '');
const products = JSON.parse(json);
const normalizeName = value => value.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const seenNames = new Set();
const duplicates = [];
for (const product of products) {
  const key = normalizeName(product.name);
  if (seenNames.has(key)) duplicates.push(product.name);
  seenNames.add(key);
}
if (duplicates.length) throw new Error(`Duplicate normalized product names found: ${duplicates.slice(0, 8).join(', ')}`);

const slug = value => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'product';
const bases = products.map(product => slug(product.name));
const counts = bases.reduce((map, value) => map.set(value, (map.get(value) || 0) + 1), new Map());
const windowsReserved = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[character]);
const list = values => (Array.isArray(values) ? values.filter(Boolean) : []);
const detailsDir = path.join(root, 'products');
fs.mkdirSync(detailsDir, { recursive: true });
const manifestPath = path.join(detailsDir, '.generated-product-pages.json');
if (fs.existsSync(manifestPath)) {
  const priorPages = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  for (const priorPage of priorPages) {
    const priorPath = path.join(detailsDir, priorPage);
    if (path.dirname(priorPath) === detailsDir && priorPage.endsWith('.html') && fs.existsSync(priorPath)) fs.unlinkSync(priorPath);
  }
}
const generatedPages = [];
let excludedThinPages = 0;

const styles = `
:root{color-scheme:dark;--bg:#060a12;--panel:#0d1a2a;--line:rgba(120,190,240,.23);--blue:#1687ff;--text:#f2f7ff;--muted:#b4c6d8}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 85% 10%,rgba(18,91,157,.2),transparent 32rem),var(--bg);color:var(--text);font:500 16px/1.65 Manrope,Arial,sans-serif}
a{color:inherit;text-decoration:none}.bar{height:76px;padding:0 clamp(22px,6vw,100px);display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);background:rgba(6,10,18,.86)}
.brand{font-size:14px;font-weight:800;letter-spacing:.1em}.brand small{display:block;margin-top:3px;color:#8ecbff;font-size:8px;letter-spacing:.2em}
main{width:min(980px,calc(100% - 44px));margin:0 auto;padding:52px 0 90px}.crumb{color:#9ec8e8;font-size:12px}.crumb span{padding:0 9px;color:#5caeff}
.eyebrow{margin:52px 0 14px;color:#80c8ff;font:500 11px 'DM Mono',monospace;letter-spacing:.14em;text-transform:uppercase}
h1{margin:0 0 20px;font-size:clamp(36px,6vw,68px);line-height:1.04;letter-spacing:-.055em;overflow-wrap:anywhere}
.intro{max-width:780px;color:#ced9e6;font-size:clamp(17px,2vw,20px);line-height:1.7}.facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:36px 0}
.fact{padding:19px 20px;border:1px solid var(--line);border-radius:9px;background:linear-gradient(145deg,rgba(16,33,53,.85),rgba(8,16,28,.8))}
.fact b{display:block;margin-bottom:6px;color:#85caff;font-size:11px;letter-spacing:.07em;text-transform:uppercase}.fact span{color:#e4edf6}
.actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:34px}.button{display:inline-flex;align-items:center;gap:12px;padding:13px 19px;border:1px solid transparent;border-radius:6px;font-size:13px;font-weight:800}
.primary{background:linear-gradient(110deg,#0878d5,#078ab7);color:white}.secondary{border-color:rgba(160,208,245,.46);background:rgba(9,21,36,.65)}
.note{margin-top:30px;color:#9db1c7;font-size:13px}footer{padding:20px clamp(22px,6vw,100px);border-top:1px solid var(--line);color:#9db1c7;font-size:12px}
.catalogue-product-link{color:inherit}.catalogue-product-link:hover{color:#85caff;text-decoration:underline;text-underline-offset:3px}
@media(max-width:620px){.bar{height:66px}.facts{grid-template-columns:1fr}main{padding:35px 0 60px}.eyebrow{margin-top:38px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
`;
fs.writeFileSync(path.join(root, 'product-detail.css'), styles.trimStart());

for (let index = 0; index < products.length; index++) {
  const product = products[index];
  let base = bases[index];
  if (windowsReserved.test(base)) base = `product-${base}`;
  const fileName = `${base}${counts.get(bases[index]) > 1 ? `-${index + 1}` : ''}.html`;
  const types = list(product.types);
  const categories = list(product.categories);
  const applications = list(product.applications);
  const grades = list(product.grades);
  const certifications = list(product.certifications);
  const genericApplication = applications.length > 0 && applications.every(value =>
    /^(pharmaceutical intermediate|pharmaceutical product|general|other(?:\s*\/\s*unclassified)?|n\/?a|not specified)$/i.test(value.trim()));
  const unverifiedDocuments = certifications.length > 0 && certifications.every(value =>
    /^(certificate to be verified|availability to be confirmed\.?|under development|filing in process)$/i.test(value.trim()));
  const thinPage = grades.length === 0 && genericApplication && unverifiedDocuments;
  if (thinPage) excludedThinPages++;
  const robotsDirective = thinPage ? 'noindex,follow' : 'index,follow';
  const detailedTitle = `${product.name} | ${types[0] || 'Pharmaceutical product'} | ConnectCare Pharma`;
  const brandedTitle = `${product.name} | ConnectCare Pharma`;
  const title = detailedTitle.length <= 65 ? detailedTitle : brandedTitle.length <= 65 ? brandedTitle : product.name;
  const description = `Enquire about ${product.name}. Application: ${applications[0] || 'details on request'}. ${categories[0] || 'Pharmaceutical'} sourcing support from ConnectCare Pharma.`.slice(0, 165);
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: product.name,
    description,
    inLanguage: 'en'
  };
  const field = (label, value) => `<article class="fact"><b>${escapeHtml(label)}</b><span>${escapeHtml(value || 'Confirm with ConnectCare Pharma during enquiry.')}</span></article>`;
  const markup = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title><meta name="description" content="${escapeHtml(description)}"><meta name="robots" content="${robotsDirective}">
<meta property="og:type" content="product"><meta property="og:title" content="${escapeHtml(title)}"><meta property="og:description" content="${escapeHtml(description)}">
<link rel="stylesheet" href="../product-detail.css"><script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script></head>
<body><header class="bar"><a class="brand" href="../index.html">CONNECTCARE<small>PHARMA</small></a><a href="../products.html">Product catalogue ↗</a></header>
<main><nav class="crumb" aria-label="Breadcrumb"><a href="../index.html">Home</a><span>›</span><a href="../products.html">Products</a><span>›</span>${escapeHtml(product.name)}</nav>
<p class="eyebrow">${escapeHtml(types.join(' · ') || 'Product')}</p><h1>${escapeHtml(product.name)}</h1>
<p class="intro">${escapeHtml(description)}</p>
<section class="facts" aria-label="Product information">
${field('Product type', types.join(' · '))}
${field('Category', categories.join(' · '))}
${field('Application', applications.join(' · '))}
${field('Grade / specification', grades.join(' · ') || 'Confirm exact grade and specification during enquiry.')}
${field('Regulatory documentation', certifications.join(' · ') || 'Confirm available documents during enquiry.')}
${field('Packaging', 'Discuss packaging requirements during enquiry.')}
${field('MOQ', 'Confirm minimum order quantity during enquiry.')}
${field('Availability', 'Confirm current availability during enquiry.')}
</section>
<div class="actions"><a class="button primary" href="../index.html#contact" data-requirement="Product enquiry: ${escapeHtml(product.name)}">Request a quote →</a><a class="button secondary" href="../products.html">Back to product catalogue</a></div>
<p class="note">Product specifications, documentation and supply terms are confirmed for each enquiry.</p></main>
<footer>ConnectCare Pharma · International pharmaceutical sourcing and supply coordination</footer>
<script src="../direct-inquiry.js"></script></body></html>`;
  fs.writeFileSync(path.join(detailsDir, fileName), markup);
  generatedPages.push(fileName);
}
fs.writeFileSync(manifestPath, JSON.stringify(generatedPages));
const directoryItems = products.map((product, index) => {
  let base = bases[index];
  if (windowsReserved.test(base)) base = `product-${base}`;
  const fileName = `${base}${counts.get(bases[index]) > 1 ? `-${index + 1}` : ''}.html`;
  return `<li><a href="products/${fileName}">${escapeHtml(product.name)}</a><span>${escapeHtml(list(product.types).join(' · '))}</span></li>`;
}).join('');
const directoryPage = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pharmaceutical Product Directory | ConnectCare Pharma</title><meta name="description" content="Browse ConnectCare Pharma's pharmaceutical and specialty product directory by product name, category, application and type."><meta name="robots" content="index,follow"><link rel="stylesheet" href="product-detail.css"><style>.directory-list{list-style:none;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 16px}.directory-list li{min-width:0;padding:12px 14px;border:1px solid var(--line);border-radius:7px;background:var(--panel)}.directory-list a{display:block;font-weight:700;overflow-wrap:anywhere}.directory-list span{display:block;margin-top:4px;color:var(--muted);font-size:12px}@media(max-width:620px){.directory-list{grid-template-columns:1fr}}</style></head><body><header class="bar"><a class="brand" href="index.html">CONNECTCARE<small>PHARMA</small></a><a href="products.html">Product search ↗</a></header><main><nav class="crumb" aria-label="Breadcrumb"><a href="index.html">Home</a><span>›</span><a href="products.html">Products</a><span>›</span> Product directory</nav><p class="eyebrow">Product catalogue</p><h1>Browse our product directory</h1><p class="intro">Explore ${products.length.toLocaleString()} listed products by name and type. Grade, documentation and supply details are confirmed for each enquiry.</p><ul class="directory-list">${directoryItems}</ul></main><footer>ConnectCare Pharma · International pharmaceutical sourcing and supply coordination</footer></body></html>`;
fs.writeFileSync(path.join(root, 'product-directory.html'), directoryPage);
console.log(`Created ${products.length} unique SEO product pages. ${excludedThinPages} low-information pages are noindex,follow. No duplicate normalized product names found.`);
