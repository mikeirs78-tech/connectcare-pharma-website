(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    const wash = document.createElement('div');
    wash.className = 'cc-aurora';
    wash.setAttribute('aria-hidden', 'true');
    document.body.append(wash);
    gsap.to(wash, {
      xPercent: 10, yPercent: -8, rotation: 9, ease: 'none',
      scrollTrigger: { trigger: document.documentElement, start: 'top top', end: 'max', scrub: 1.3 }
    });
    let light, move, hide;
    if (matchMedia('(pointer: fine) and (hover: hover) and (min-width: 701px)').matches) {
      light = document.createElement('div');
      light.className = 'cc-pointer-light';
      light.setAttribute('aria-hidden', 'true');
      document.body.append(light);
      const center = () => -light.offsetWidth / 2;
      const x = gsap.quickTo(light, 'x', { duration: .65, ease: 'power2.out' });
      const y = gsap.quickTo(light, 'y', { duration: .65, ease: 'power2.out' });
      const opacity = gsap.quickTo(light, 'opacity', { duration: .45 });
      move = event => {
        x(event.clientX + center());
        y(event.clientY + center());
        opacity(1);
      };
      hide = () => opacity(0);
      window.addEventListener('pointermove', move, { passive: true });
      document.documentElement.addEventListener('pointerleave', hide);
      window.addEventListener('blur', hide);
    }
    return () => {
      window.removeEventListener('pointermove', move);
      if (hide) {
        document.documentElement.removeEventListener('pointerleave', hide);
        window.removeEventListener('blur', hide);
      }
      gsap.killTweensOf([wash, ...(light ? [light] : [])]);
      wash.remove();
      light?.remove();
    };
  });
})();
