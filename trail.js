/* Garden path for the about and portfolio pages.
   Each titled section gets a lantern beside its heading. Lanterns start unlit and
   light one by one as you scroll down the stepping-stone path. */
(() => {
  // each button becomes a lotus on a lily pad. the flower is drawn petal by petal so it can open smoothly on hover
  const petal = (len, w) => `M0 0 C${-w} ${-len * .3} ${-w} ${-len * .72} 0 ${-len} C${w} ${-len * .72} ${w} ${-len * .3} 0 0Z`;
  // back to front: [length, width, angle when open, angle when shut, delay]
  const PETALS = [
    [64, 15, 0, 0, .12],
    [100, 26, -21, -7, .08], [100, 26, 21, 7, .08],
    [100, 27, -53, -11, .04], [100, 27, 53, 11, .04],
    [96, 25, -82, -4, 0], [96, 25, 82, 4, 0],
  ];
  const flower =
    '<svg viewBox="-106 -106 212 112" aria-hidden="true"><defs>' +
    '<linearGradient id="petal-wash" x1="0" y1="1" x2="0" y2="0">' +
    '<stop offset="0" stop-color="#fef1de"/><stop offset=".45" stop-color="#fbd5c8"/><stop offset="1" stop-color="#f6a9aa"/>' +
    '</linearGradient></defs>' +
    PETALS.slice(0, 5).map(([l, w, o, c, d]) => `<path class="petal" d="${petal(l, w)}" style="--open:${o}deg;--shut:${c}deg;--wait:${d}s"/>`).join('') +
    '<ellipse class="seed" cx="-9" cy="-24" rx="6" ry="4.6" transform="rotate(20 -9 -24)"/><ellipse class="seed" cx="9" cy="-24" rx="6" ry="4.6" transform="rotate(-20 9 -24)"/>' +
    PETALS.slice(5).map(([l, w, o, c, d]) => `<path class="petal" d="${petal(l, w)}" style="--open:${o}deg;--shut:${c}deg;--wait:${d}s"/>`).join('') +
    '</svg>';
  document.querySelectorAll('.btn').forEach((btn, n) => {
    const label = btn.textContent.trim();
    btn.classList.add('btn--lotus');
    // only the first copy needs the gradient definition; ids must be unique on the page
    btn.innerHTML = '<span class="btn__flower">' + (n ? flower.replace(/<defs>.*<\/defs>/, '') : flower) + '</span><span class="btn__pad"></span>';
    btn.querySelector('.btn__pad').textContent = label;
  });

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
