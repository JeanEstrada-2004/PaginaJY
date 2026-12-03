// Comportamiento común a todas las páginas: scroll suave, cabecera, menú móvil,
// botón flotante de WhatsApp y revelados.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const motionOk = document.documentElement.classList.contains('motion-ok');

// Scroll suave, discreto (solo con movimiento permitido)
if (motionOk) {
  const lenis = new Lenis({ duration: 1.05, easing: (t) => 1 - Math.pow(1 - t, 3.2) });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  (window as any).__lenis = lenis;
}

// Cabecera: sombra suave al bajar
const header = document.querySelector<HTMLElement>('[data-header]');
const fab = document.querySelector<HTMLElement>('.wa-float');
const onScroll = () => {
  const y = window.scrollY;
  header?.classList.toggle('is-stuck', y > 8);
  fab?.classList.toggle('is-on', y > window.innerHeight * 0.6);
};
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

// Menú móvil
const btn = document.querySelector<HTMLButtonElement>('[data-menu-btn]');
const menu = document.querySelector<HTMLElement>('[data-menu]');
if (btn && menu) {
  const setOpen = (open: boolean) => {
    btn.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    header?.classList.toggle('is-stuck', open || window.scrollY > 8);
  };
  btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      btn.focus();
    }
  });
  window.matchMedia('(min-width: 64rem)').addEventListener('change', (m) => m.matches && setOpen(false));
}

// Revelados: barrido (clip-path), subida suave y trazas de circuito que se dibujan
if (motionOk) {
  ScrollTrigger.batch('[data-wipe]', {
    start: 'top 88%',
    once: true,
    onEnter: (els) =>
      gsap.to(els, { clipPath: 'inset(0 0% 0 0)', duration: 1, ease: 'power3.inOut', stagger: 0.08 }),
  });
  ScrollTrigger.batch('[data-rise]', {
    start: 'top 90%',
    once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06 }),
  });
  ScrollTrigger.batch('[data-trace], [data-bus]', {
    start: 'top 92%',
    once: true,
    onEnter: (els) => els.forEach((el) => el.classList.add('is-drawn')),
  });
}

// Profundidad en la foto principal de fichas y casos: se desliza dentro de su marco
if (motionOk) {
  document.querySelectorAll<HTMLElement>('[data-depth]').forEach((m) => {
    const img = m.querySelector('img');
    if (!img) return;
    gsap.fromTo(
      img,
      { scale: 1.12, yPercent: -4 },
      { yPercent: 4, ease: 'none', scrollTrigger: { trigger: m, start: 'top 10%', end: 'bottom top', scrub: true } },
    );
  });
}

export { gsap, ScrollTrigger, motionOk };
