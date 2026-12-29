(() => {
  const { categories, products } = window.API_CATALOG;
  const grid = document.querySelector('#category-grid'), input = document.querySelector('#api-search'), count = document.querySelector('#result-count');
  const dialog = document.querySelector('#category-dialog'), detail = document.querySelector('#dialog-content');
  const productCount = (slug) => products.filter((product) => product.category === slug).length;
  const icon = '<i class="api-icon" aria-hidden="true"></i>';
  function render(query = '') {
    const term = query.trim().toLowerCase();
    const matches = categories.filter((category) => `${category.name} ${category.description} ${category.slug}`.toLowerCase().includes(term));
    count.textContent = term ? `${matches.length} category${matches.length === 1 ? '' : 'ies'} found` : `${categories.length} therapeutic API categories`;
    grid.innerHTML = matches.map((category, index) => `<article class="api-card" style="--delay:${Math.min(index, 8) * 35}ms"><span>${String(index + 1).padStart(2,'0')}</span>${icon}<h3>${category.name}</h3><p>${category.description}</p><small>${productCount(category.slug) ? `${productCount(category.slug)} listed products` : 'Requirement-based sourcing'}</small><button type="button" data-category="${category.slug}">View APIs <b>→</b></button></article>`).join('') || '<p class="empty-state">No API category matches that search. Send your requirement and our team will help.</p>';
  }
  function openCategory(slug) {
    const category = categories.find((item) => item.slug === slug); if (!category) return;
    const listed = products.filter((product) => product.category === slug);
    detail.innerHTML = `<p class="eyebrow"><span></span>API category</p><p class="dialog-crumb">API Products / ${category.name}</p><h2>${category.name}</h2><p class="dialog-intro">${category.description}</p>${listed.length ? `<div class="api-product-list">${listed.map((product) => `<article><h3>${product.name}</h3><p>${product.cas ? `CAS: ${product.cas}` : 'Product details available on request.'}</p><a href="index.html#contact" data-requirement="${product.name}">Request a quote →</a></article>`).join('')}</div>` : '<div class="data-note"><strong>Product availability is confirmed against your requirement.</strong><p>Send the molecule name, CAS number, grade and quantity. Our sourcing team will respond with suitable supply options and available documentation.</p></div>'}<a class="button primary" href="index.html#contact" data-requirement="${category.name}">Send your requirement <b>→</b></a>`;
    dialog.showModal();
  }
  document.addEventListener('click', (event) => { const button = event.target.closest('[data-category]'); if (button) openCategory(button.dataset.category); const requirement = event.target.closest('[data-requirement]'); if (requirement) localStorage.setItem('connectcare-requirement', requirement.dataset.requirement); });
  document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  input.addEventListener('input', () => render(input.value));
  document.querySelector('#clear-search').addEventListener('click', () => { input.value = ''; input.focus(); render(); });
  document.querySelector('#year').textContent = new Date().getFullYear(); render();
})();
