/* Garden path for the about and portfolio pages.
   Each titled section gets a lantern beside its heading. Lanterns start unlit and
   light one by one as you scroll down the stepping-stone path. */
(() => {
  // each button becomes a lotus on a lily pad; the opening animation itself is lotus-hover.css
  for (const btn of document.querySelectorAll('.btn')) {
    const label = btn.textContent.trim();
    btn.classList.add('btn--lotus', 'lotus-hover');
    btn.innerHTML = '<span class="btn__pad"></span>';
    btn.firstChild.textContent = label;
  }

  const sections = [...document.querySelectorAll('.section')].filter((s) => s.querySelector('.section__title'));
  if (!sections.length) return;
  document.documentElement.classList.add('has-trail');

  for (const section of sections) {
    section.classList.add('trail');
    const lantern = document.createElement('span');
    lantern.className = 'trail__lantern';
    lantern.setAttribute('aria-hidden', 'true');
    lantern.innerHTML = '<img src="assets/garden/lantern-path.png" alt="" />';
    section.prepend(lantern);
  }

  sections[0].classList.add('trail--first');
  sections[sections.length - 1].classList.add('trail--last');

  const light = (section) => section.classList.add('is-lit');
  if (!('IntersectionObserver' in window)) { sections.forEach(light); return; }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) { light(entry.target); observer.unobserve(entry.target); }
    }
  }, { rootMargin: '0px 0px -22% 0px', threshold: 0 });
  sections.forEach((s) => observer.observe(s));
})();
