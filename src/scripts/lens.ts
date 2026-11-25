const hero = document.querySelector<HTMLElement>('[data-lens]');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (hero && finePointer && !reduce) {
  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--lx', `${e.clientX - r.left}px`);
    hero.style.setProperty('--ly', `${e.clientY - r.top}px`);
    hero.classList.add('lens-on');
  });
  hero.addEventListener('pointerleave', () => hero.classList.remove('lens-on'));
}
