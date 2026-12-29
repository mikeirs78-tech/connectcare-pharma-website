# ConnectCare Pharma Website

Static website and product catalogue for ConnectCare Pharma featuring:

- Scroll-synchronised hero canvas sequence (`assets/frames/`)
- Interactive global markets globe (`assets/globe/`)
- Full pharmaceutical product catalogue and 2,783 generated product detail pages (`products/`)
- Category pages for APIs, Resins, Global Markets, and Product Directory

## Local preview

Serve the repository root with any static HTTP server, or run:

```bash
node server.cjs
```

Then open `http://localhost:4174`.

## Scripts

- `scripts/generate-product-pages.mjs` — regenerates the product detail pages from `catalogue-data.js`
- `scripts/generate-sitemap.mjs <https-site-url>` — generates `sitemap.xml`, updates `robots.txt`, and adds canonical URLs