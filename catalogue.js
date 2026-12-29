(() => {
  const products = window.CONNECTCARE_PRODUCTS;
  const insertionPoint = document.querySelector('.category-section') || document.querySelector('#products.products');
  if (!Array.isArray(products) || !insertionPoint) return;

  const escape = (value) => String(value || '').replace(/[&<>"']/g, (character) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[character]);
  const slugFor = (value) => String(value || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'product';
  const slugs = products.map((product) => slugFor(product.name));
  const slugCounts = slugs.reduce((counts, slug) => counts.set(slug, (counts.get(slug) || 0) + 1), new Map());
  const productIndexes = new Map(products.map((product, index) => [product, index]));
  const productHref = (product) => {
    const index = productIndexes.get(product);
    const slug = slugs[index];
    return `products/${slug}${slugCounts.get(slug) > 1 ? `-${index + 1}` : ''}.html`;
  };
  const values = (key) => [...new Set(products.flatMap((product) => product[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const section = document.createElement('section');
  section.className = 'catalogue-section';
  section.id = 'catalogue';
  section.innerHTML = `<div class="catalogue-shell"><header class="catalogue-top"><div><p class="eyebrow"><span></span>Full product portfolio</p><h2>Find the right<br><em>product.</em></h2></div><p>Search our sourcing portfolio by product, <strong>type</strong>, category or application. Product availability and documentation are confirmed for each enquiry.</p></header><a class="catalogue-directory-link" href="product-directory.html">Browse all products →</a><div class="catalogue-filters"><input id="catalogue-search" type="search" placeholder="Search product, application or grade" aria-label="Search product catalogue"><select id="catalogue-type" aria-label="Filter catalogue by type"><option value="">All types</option>${values('types').map((value) => `<option>${escape(value)}</option>`).join('')}</select><select id="catalogue-category" aria-label="Filter catalogue by category"><option value="">All categories</option>${values('categories').map((value) => `<option>${escape(value)}</option>`).join('')}</select></div><p class="catalogue-count" id="catalogue-count" aria-live="polite"></p><div class="catalogue-table-wrap"><table class="catalogue-table"><thead><tr><th>Product</th><th>Type</th><th>Category</th><th>Application</th><th>Certification / grade</th><th>Enquiry</th></tr></thead><tbody id="catalogue-results"></tbody></table></div><footer class="catalogue-pages"><p id="catalogue-page-status"></p><div><button type="button" id="catalogue-previous">Previous</button><button type="button" id="catalogue-next">Next</button></div></footer></div>`;
  if (insertionPoint.matches('#products.products')) insertionPoint.append(section);
  else insertionPoint.insertAdjacentElement('afterend', section);
  document.dispatchEvent(new CustomEvent('connectcare:catalogue-ready', { detail: section }));

  const search = section.querySelector('#catalogue-search');
  const type = section.querySelector('#catalogue-type');
  const category = section.querySelector('#catalogue-category');
  const results = section.querySelector('#catalogue-results');
  const count = section.querySelector('#catalogue-count');
  const pageStatus = section.querySelector('#catalogue-page-status');
  const previous = section.querySelector('#catalogue-previous');
  const next = section.querySelector('#catalogue-next');
  const pageSize = 24;
  let page = 1;
  const initialParameters = new URLSearchParams(location.search);
  const initialSearch = initialParameters.get('search');
  const initialType = initialParameters.get('type');
  const initialCategory = initialParameters.get('category');
  if (initialSearch) search.value = initialSearch;
  if (initialType && [...type.options].some((option) => option.value === initialType)) type.value = initialType;
  if (initialCategory && [...category.options].some((option) => option.value === initialCategory)) category.value = initialCategory;

  function filtered() {
    const term = search.value.trim().toLowerCase();
    return products.filter((product) => (!type.value || product.types.includes(type.value)) && (!category.value || product.categories.includes(category.value)) && (!term || [product.name, ...product.types, ...product.categories, ...product.applications, ...product.certifications, ...product.grades].join(' ').toLowerCase().includes(term)));
  }

  function render() {
    const matches = filtered();
    const pages = Math.max(1, Math.ceil(matches.length / pageSize));
    page = Math.min(page, pages);
    const start = (page - 1) * pageSize;
    const visible = matches.slice(start, start + pageSize);
    count.textContent = `${matches.length.toLocaleString()} of ${products.length.toLocaleString()} products`;
    pageStatus.textContent = matches.length ? `Showing ${start + 1}–${Math.min(start + pageSize, matches.length)} of ${matches.length.toLocaleString()}` : 'No matching products';
    results.innerHTML = visible.length ? visible.map((product) => `<tr><td><a class="catalogue-product catalogue-product-link" href="${productHref(product)}">${escape(product.name)}</a>${product.grades.length ? `<span class="catalogue-product-meta">${escape(product.grades.join(' · '))}</span>` : ''}</td><td>${product.types.map((item) => `<span class="catalogue-type">${escape(item)}</span>`).join('')}</td><td>${escape(product.categories.join(' · '))}</td><td>${escape(product.applications.join(' · '))}</td><td class="catalogue-cert">${escape(product.certifications.join(' · ') || 'Available on request')}</td><td><a class="catalogue-quote" href="index.html#contact" data-requirement="${escape(`Product enquiry: ${product.name} (${product.types.join(' / ')})`)}">Request a quote <b>→</b></a></td></tr>`).join('') : '<tr><td colspan="6">No products match this search. Please send us your requirement.</td></tr>';
    previous.disabled = page === 1;
    next.disabled = page === pages;
  }

  [search, type, category].forEach((control) => control.addEventListener('input', () => { page = 1; render(); }));
  previous.addEventListener('click', () => { page -= 1; render(); });
  next.addEventListener('click', () => { page += 1; render(); });
  section.addEventListener('click', (event) => { const quote = event.target.closest('[data-requirement]'); if (quote) localStorage.setItem('connectcare-requirement', quote.dataset.requirement); });
  render();
})();
