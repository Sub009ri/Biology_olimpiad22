// Language switcher: slide the pill to the chosen language, then navigate.
// The page change itself is animated with cross-document View Transitions (global.css).
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const supportsVT = CSS.supports('view-transition-name', 'none');

document.querySelectorAll<HTMLElement>('[data-lang-switch]').forEach((sw) => {
  sw.addEventListener('click', (e) => {
    const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a.lang');
    if (!link || link.classList.contains('active') || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    sw.style.setProperty('--i', link.dataset.index ?? '0');
    sw.querySelector('.lang.active')?.classList.remove('active');
    link.classList.add('active');
    // Keep the scroll position across languages (same page, same section).
    try { sessionStorage.setItem('lang-switch-scroll', String(window.scrollY)); } catch {}
    if (!supportsVT && !reduce) document.documentElement.classList.add('leaving');
    window.setTimeout(() => { window.location.href = link.href; }, reduce ? 0 : 380);
  });
});

// Restore scroll after a language switch.
try {
  const y = sessionStorage.getItem('lang-switch-scroll');
  if (y !== null) {
    sessionStorage.removeItem('lang-switch-scroll');
    window.scrollTo({ top: Number(y), behavior: 'instant' as ScrollBehavior });
  }
} catch {}
