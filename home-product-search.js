(() => {
  const products = window.CONNECTCARE_PRODUCTS;
  const productsSection = document.querySelector('.products');
  if (!Array.isArray(products) || !productsSection) return;
  const escape = (value) => String(value || '').replace(/[&<>"']/g, (character) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[character]);
  const values = (key) => [...new Set(products.flatMap((product) => product[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const options = (items) => items.map((item) => `<option value="${escape(item)}">${escape(item)}</option>`).join('');
  const searchPanel = document.createElement('div');
  searchPanel.className = 'home-product-search reveal';
  searchPanel.innerHTML = `<form><div class="home-product-controls"><input type="search" aria-label="Search the product portfolio" placeholder="Search by product, API, excipient, chemical or application"><select aria-label="Filter products by type"><option value="">All types</option>${options(values('types'))}</select><select aria-label="Filter products by category"><option value="">All categories</option>${options(values('categories'))}</select></div><button type="submit" class="button primary">Search products <b>→</b></button></form><p>Search ${products.length.toLocaleString()} products by name, type, category or application.</p><div class="home-product-results home-search-hidden" aria-live="polite"></div>`;
  productsSection.append(searchPanel);
  const input = searchPanel.querySelector('input');
  const results = searchPanel.querySelector('.home-product-results');
  const type = searchPanel.querySelector('select[aria-label="Filter products by type"]');
  const category = searchPanel.querySelector('select[aria-label="Filter products by category"]');
  const find = (term) => products.filter((product) => (!type.value || product.types.includes(type.value)) && (!category.value || product.categories.includes(category.value)) && (!term || [product.name, ...product.types, ...product.categories, ...product.applications, ...product.grades].join(' ').toLowerCase().includes(term))).slice(0, 5);
  const destination = (query = input.value.trim()) => { const parameters = new URLSearchParams(); if (query) parameters.set('search', query); if (type.value) parameters.set('type', type.value); if (category.value) parameters.set('category', category.value); return `products.html${parameters.size ? `?${parameters}` : ''}#catalogue`; };
  function render() {
    const query = input.value.trim();
    if (query.length < 2 && !type.value && !category.value) { results.classList.add('home-search-hidden'); results.innerHTML = ''; return; }
    const matches = find(query.toLowerCase());
    results.classList.remove('home-search-hidden');
    results.innerHTML = matches.length ? matches.map((product) => `<a class="home-product-result" href="${destination(product.name)}"><div><strong>${escape(product.name)}</strong><small>${escape(product.types.join(' · '))} · ${escape(product.categories.join(' · '))}</small></div><span>View →</span></a>`).join('') : `<p class="home-search-empty">No exact product match. Search the full portfolio to submit your requirement.</p>`;
  }
  input.addEventListener('input', render);
  type.addEventListener('change', render);
  category.addEventListener('change', render);
  searchPanel.querySelector('form').addEventListener('submit', (event) => { event.preventDefault(); location.href = destination(); });
  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add('in-view'); observer.unobserve(entry.target); } }), { threshold: .13 });
  observer.observe(searchPanel);
})();
