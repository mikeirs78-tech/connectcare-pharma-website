(() => {
  const productNav = Array.from(document.querySelectorAll('#site-nav a')).find((link) => link.textContent.trim() === 'Products');
  if (productNav) { productNav.href = 'products.html'; productNav.textContent = 'Products'; }
  const marketNav = Array.from(document.querySelectorAll('#site-nav a')).find((link) => link.textContent.trim() === 'Markets');
  if (marketNav) { marketNav.href = 'global-markets.html'; marketNav.textContent = 'Global Markets'; }
  const apiCard = Array.from(document.querySelectorAll('.product-card')).find((card) => card.querySelector('h3')?.textContent.includes('Active Pharmaceutical Ingredients'));
  if (apiCard) apiCard.href = 'products.html';
  const requirement = localStorage.getItem('connectcare-requirement');
  const message = document.querySelector('#contact-form textarea[name="message"]');
  if (requirement && message && !message.value) { message.value = `Requirement: ${requirement}\n\n`; localStorage.removeItem('connectcare-requirement'); }
})();
