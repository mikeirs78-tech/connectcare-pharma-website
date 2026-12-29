(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    const cleanups = [];
    const hero = document.querySelector('.hero');
    const title = hero?.querySelector('.hero-content h1');
    if (title) {
      // The frame sequence remains controlled by the existing canvas renderer.
      gsap.to(title, {
        yPercent: -8, opacity: .85, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: .8 }
      });
    }
    const revealHeading = heading => {
      if (!heading || heading.dataset.cinematicHeading) return;
      heading.dataset.cinematicHeading = 'true';
      cleanups.push(() => delete heading.dataset.cinematicHeading);
      if (heading.getBoundingClientRect().top < innerHeight) return;
      gsap.fromTo(heading, { y: 18, opacity: .78 }, {
        y: 0, opacity: 1, duration: .85, ease: 'power2.out',
        scrollTrigger: { trigger: heading, start: 'top 92%', once: true }
      });
    };
    document.querySelectorAll('main section:not(.hero) h1, main section:not(.hero) h2').forEach(revealHeading);
    const catalogueReady = event => {
      event.detail.querySelectorAll('h2').forEach(revealHeading);
      ScrollTrigger.refresh();
    };
    document.addEventListener('connectcare:catalogue-ready', catalogueReady);
    cleanups.push(() => document.removeEventListener('connectcare:catalogue-ready', catalogueReady));
    if (matchMedia('(min-width: 901px) and (pointer: fine)').matches) {
      const orb = document.querySelector('.hero-orb');
      if (orb) gsap.to(orb, {
        xPercent: -10, yPercent: 9, ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 1.2 }
      });
    }
    const fine = matchMedia('(pointer: fine) and (hover: hover)');
    if (fine.matches) {
      const cursor = document.createElement('div');
      cursor.className = 'cinematic-cursor';
      cursor.setAttribute('aria-hidden', 'true');
      document.body.append(cursor);
      const x = gsap.quickTo(cursor, 'x', { duration: .22, ease: 'power2.out' });
      const y = gsap.quickTo(cursor, 'y', { duration: .22, ease: 'power2.out' });
      const show = gsap.quickTo(cursor, 'opacity', { duration: .18 });
      const move = event => {
        x(event.clientX); y(event.clientY); show(1);
        cursor.classList.toggle('is-active', !!event.target.closest('a,button,input,select,textarea'));
      };
      const hide = () => show(0);
      window.addEventListener('pointermove', move, { passive: true });
      document.documentElement.addEventListener('pointerleave', hide);
      cleanups.push(() => {
        window.removeEventListener('pointermove', move);
        document.documentElement.removeEventListener('pointerleave', hide);
        gsap.killTweensOf(cursor); cursor.remove();
      });
      document.querySelectorAll('.button').forEach(button => {
        const arrow = button.querySelector('b');
        if (!arrow) return;
        const ax = gsap.quickTo(arrow, 'x', { duration: .35, ease: 'power2.out' });
        const ay = gsap.quickTo(arrow, 'y', { duration: .35, ease: 'power2.out' });
        const follow = event => {
          const rect = button.getBoundingClientRect();
          ax((event.clientX - rect.left - rect.width / 2) * .1);
          ay((event.clientY - rect.top - rect.height / 2) * .1);
        };
        const reset = () => { ax(0); ay(0); };
        button.addEventListener('pointermove', follow);
        button.addEventListener('pointerleave', reset);
        cleanups.push(() => {
          button.removeEventListener('pointermove', follow);
          button.removeEventListener('pointerleave', reset);
          gsap.killTweensOf(arrow);
        });
      });
    }
    return () => cleanups.forEach(cleanup => cleanup());
  });
})();
