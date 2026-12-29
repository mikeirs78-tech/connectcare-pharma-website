(() => {
  const headingStyles = document.createElement('link');
  headingStyles.rel = 'stylesheet';
  headingStyles.href = 'hero-heading-size.css';
  document.head.append(headingStyles);
  const contactStyles = document.createElement('link');
  contactStyles.rel = 'stylesheet';
  contactStyles.href = 'contact-details.css';
  document.head.append(contactStyles);
  if (document.querySelector('.market-visual')) {
    const globeStyles = document.createElement('link');
    globeStyles.rel = 'stylesheet';
    globeStyles.href = 'global-globe.css';
    document.head.append(globeStyles);
    if (!document.querySelector('script[src*="global-globe.js"]')) {
      const globeScript = document.createElement('script');
      globeScript.src = 'global-globe.js';
      document.body.append(globeScript);
    }
  }
  const $ = (selector) => document.querySelector(selector);
  const homeSearchStyles = document.createElement('link');
  homeSearchStyles.rel = 'stylesheet';
  homeSearchStyles.href = 'catalogue.css';
  document.head.append(homeSearchStyles);
  const catalogueData = document.createElement('script');
  catalogueData.src = 'catalogue-data.js';
  catalogueData.onload = () => { const catalogue = document.createElement('script'); catalogue.src = 'catalogue.js'; document.body.append(catalogue); };
  document.body.append(catalogueData);
  const hero = $('.hero');
  const canvas = $('#sequence-canvas');
  const context = canvas.getContext('2d', { alpha: false });
  canvas.style.opacity = '0';
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  const count = 240;
  const frameVersion = 'enhanced-240-v1';
  const frames = new Array(count);
  let current = -1, target = 0, ticking = false, canvasWidth = 0, canvasHeight = 0;
  const source = (index) => `assets/frames/frame_${String(index + 1).padStart(6, '0')}.jpg?v=${frameVersion}`;

  function load(index) {
    if (index < 0 || index >= count || frames[index]) return;
    const image = new Image();
    image.decoding = 'async';
    image.src = source(index);
    image.onload = () => { if (index === target || current < 0) draw(index); };
    image.onerror = () => { frames[index] = null; };
    frames[index] = image;
  }

  function draw(index) {
    const image = frames[index];
    if (!image?.naturalWidth) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const width = innerWidth, height = innerHeight;
    if (canvasWidth !== width * dpr || canvasHeight !== height * dpr) {
      canvasWidth = canvas.width = Math.round(width * dpr);
      canvasHeight = canvas.height = Math.round(height * dpr);
    }
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const imageWidth = image.naturalWidth * scale, imageHeight = image.naturalHeight * scale;
    context.fillStyle = '#05070d';
    context.fillRect(0, 0, width, height);
    context.drawImage(image, (width - imageWidth) / 2, (height - imageHeight) / 2, imageWidth, imageHeight);
    canvas.style.opacity = '1';
    current = index;
  }

  function update() {
    ticking = false;
    const range = Math.max(1, hero.offsetHeight - innerHeight);
    const progress = Math.max(0, Math.min(1, -hero.getBoundingClientRect().top / range));
    target = Math.round(progress * (count - 1));
    for (let index = target - 5; index <= target + 12; index++) load(index);
    if (frames[target]?.naturalWidth) draw(target);
    const pageHeight = document.documentElement.scrollHeight - innerHeight;
    $('.progress i').style.width = `${Math.min(100, scrollY / pageHeight * 100)}%`;
    $('.site-header').classList.toggle('scrolled', scrollY > 24);
  }

  function preload() {
    let index = 0;
    const pump = () => {
      for (let item = 0; item < 7 && index < count; item++, index++) load(index);
      if (index < count) setTimeout(pump, 80);
    };
    pump();
  }

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  load(0);
  if (!reducedMotion.matches) preload();
  update();
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', () => draw(current < 0 ? 0 : current), { passive: true });

  const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) { entry.target.classList.add('in-view'); observer.unobserve(entry.target); }
  }), { threshold: .13 });
  document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));

  const menu = $('.menu-toggle'), nav = $('#site-nav');
  menu.addEventListener('click', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', open); });
  nav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }));
  const form = $('#contact-form');
  const contactCopy = $('.contact-copy');
  if (contactCopy) {
    const contactDetails = document.createElement('div');
    contactDetails.className = 'contact-details';
    contactDetails.innerHTML = `<a href="mailto:jack@connectcare.co.in"><span>Email</span>jack@connectcare.co.in</a><a href="https://wa.me/918460335032" target="_blank" rel="noopener"><span>WhatsApp</span>+91 84603 35032</a><a href="https://in.linkedin.com/company/connectcare-service" target="_blank" rel="noopener"><span>LinkedIn</span>ConnectCare Service</a>`;
    contactCopy.append(contactDetails);
  }
  const footer = document.querySelector('footer');
  if (footer) {
    const footerContact = document.createElement('div');
    footerContact.className = 'footer-contact';
    footerContact.innerHTML = `<a href="mailto:jack@connectcare.co.in">Email</a><a href="https://wa.me/918460335032" target="_blank" rel="noopener">WhatsApp</a><a href="https://in.linkedin.com/company/connectcare-service" target="_blank" rel="noopener">LinkedIn</a>`;
    footer.append(footerContact);
  }
  const savedRequirement = localStorage.getItem('connectcare-requirement');
  const requirementField = form.querySelector('textarea[name="message"]');
  if (savedRequirement && requirementField && !requirementField.value) {
    requirementField.value = `Requirement: ${savedRequirement}\n\n`;
    localStorage.removeItem('connectcare-requirement');
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    let firstInvalid;
    form.querySelectorAll('input, textarea').forEach((field) => {
      const error = $(`#${field.name}-error`);
      let message = '';
      if (!field.value.trim()) message = 'Please complete this field.';
      else if (field.type === 'email' && !field.validity.valid) message = 'Enter a valid work email address.';
      field.setAttribute('aria-invalid', Boolean(message));
      if (error) error.textContent = message;
      if (message && !firstInvalid) firstInvalid = field;
    });
    if (firstInvalid) { $('.form-status').textContent = 'Please review the highlighted fields.'; firstInvalid.focus(); return; }
    const details = new FormData(form);
    const body = `Name: ${details.get('name')}\nWork email: ${details.get('email')}\n\nRequirement:\n${details.get('message')}`;
    $('.form-status').textContent = 'Opening your email app to send the inquiry.';
    window.location.href = `mailto:jack@connectcare.co.in?subject=${encodeURIComponent('ConnectCare Pharma inquiry')}&body=${encodeURIComponent(body)}`;
  });
  $('#year').textContent = new Date().getFullYear();
})();
