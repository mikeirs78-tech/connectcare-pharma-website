(() => {
  const email = 'jack@connectcare.co.in';

  // Open the visitor's email app with the selected requirement prefilled.
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-requirement], .hero-content a.primary[href="#contact"]');
    if (!link) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const requirement = link.dataset.requirement || 'Pharmaceutical product inquiry';
    const subject = `ConnectCare Pharma inquiry: ${requirement}`;
    const body = `Hello ConnectCare Pharma,\n\nI would like to inquire about ${requirement}.\n\nProduct / quantity: \nDestination: \nCompany name: \n\nThank you.`;
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, true);

  if (!document.querySelector('#home')) return;
  const whatsapp = document.createElement('a');
  whatsapp.className = 'floating-whatsapp';
  whatsapp.href = 'https://wa.me/918460335032';
  whatsapp.target = '_blank';
  whatsapp.rel = 'noopener noreferrer';
  whatsapp.setAttribute('aria-label', 'Contact ConnectCare on WhatsApp');
  whatsapp.title = 'Chat on WhatsApp';
  whatsapp.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a9.8 9.8 0 0 0-8.4 14.8L2 22l5.4-1.4A9.8 9.8 0 1 0 12 2Zm0 17.8c-1.5 0-2.9-.4-4.2-1.2l-.3-.2-3.2.9.9-3.1-.2-.3A8 8 0 1 1 12 19.8Zm4.4-6c-.2-.1-1.5-.7-1.7-.8-.3-.1-.4-.1-.6.2l-.8 1c-.2.2-.3.2-.6.1-1.5-.7-2.5-1.4-3.5-3.1-.2-.3.2-.5.7-1.1.1-.2.1-.4 0-.5l-.8-1.9c-.2-.5-.5-.4-.7-.4h-.5c-.2 0-.5.1-.8.4-.9.9-1 2.1-.5 3.3.7 1.9 2.1 3.6 3.8 4.7 1.6 1.1 3.1 1.6 4.4 1.3.7-.2 1.5-.8 1.7-1.5.2-.6.2-1 .1-1.1l-.2-.2Z"/></svg>';
  document.body.append(whatsapp);
})();
