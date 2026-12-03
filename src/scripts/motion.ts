// Respuesta al puntero, común a todas las páginas. Cada efecto enciende algo
// que ya existe (nodo, etiqueta, foto); nada se mueve por adorno.
import { gsap, motionOk } from './chrome';

const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) =>
  Array.from(r.querySelectorAll<T>(s));
const mouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- Fotos etiquetadas: señalar un equipo lo enciende y acerca la foto ---------- */
$$('.lp').forEach((lp) => {
  const img = lp.querySelector('img');
  const items = $$('[data-lp-item]', lp);
  const live = (item: HTMLElement | null) => {
    lp.classList.toggle('has-live', !!item);
    items.forEach((i) => {
      const on = i === item;
      i.classList.toggle('is-live', on);
      lp.querySelector(`[data-lp-line="${i.dataset.lpItem}"]`)?.classList.toggle('is-live', on);
    });
    // la foto se acerca hacia el punto señalado, que queda quieto
    const dot = item?.querySelector<HTMLElement>('.lp__dot');
    if (img && dot) img.style.transformOrigin = `${dot.style.left} ${dot.style.top}`;
  };
  items.forEach((i) => {
    i.addEventListener('mouseenter', () => mouse && live(i));
    i.addEventListener('mouseleave', () => mouse && live(null));
    i.addEventListener('click', () => !mouse && live(i.classList.contains('is-live') ? null : i));
  });
});

if (motionOk && mouse) {
  document.documentElement.classList.add('pointer-fx');

  /* ---------- Botones magnéticos ---------- */
  $$('.btn').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      gsap.to(b, {
        '--mx': `${((e.clientX - r.left) / r.width - 0.5) * 10}px`,
        '--my': `${((e.clientY - r.top) / r.height - 0.5) * 8}px`,
        duration: 0.35,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    });
    b.addEventListener('pointerleave', () => {
      gsap.to(b, { '--mx': '0px', '--my': '0px', duration: 0.5, ease: 'expo.out', overwrite: 'auto' });
    });
  });

  /* ---------- Luz en placas ---------- */
  $$('.pm__item, .int__item, .comp__item, .cb__card, .net__core').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--px', `${e.clientX - r.left}px`);
      el.style.setProperty('--py', `${e.clientY - r.top}px`);
    });
  });

  /* ---------- Tarjetas de proyecto: inclinación leve y foto con profundidad ---------- */
  $$('.pc').forEach((card) => {
    const max = card.classList.contains('pc--lg') ? 1.4 : 3.5;
    gsap.set(card, { '--rx': '0deg', '--ry': '0deg', '--ix': '0px', '--iy': '0px' });
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      gsap.to(card, {
        '--rx': `${-ny * max * 2}deg`,
        '--ry': `${nx * max * 2}deg`,
        '--ix': `${-nx * 14}px`,
        '--iy': `${-ny * 14}px`,
        duration: 0.5,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    });
    card.addEventListener('pointerleave', () => {
      gsap.to(card, {
        '--rx': '0deg',
        '--ry': '0deg',
        '--ix': '0px',
        '--iy': '0px',
        duration: 0.7,
        ease: 'expo.out',
        overwrite: 'auto',
      });
    });
  });

  /* ---------- Subrayado del menú que viaja entre secciones ---------- */
  const list = document.querySelector<HTMLElement>('.hdr__nav ul');
  if (list) {
    const ind = document.createElement('li');
    ind.className = 'hdr__ind';
    ind.setAttribute('aria-hidden', 'true');
    list.appendChild(ind);
    const links = $$<HTMLAnchorElement>('a', list);
    const current = links.find((a) => a.getAttribute('aria-current') === 'page') ?? null;
    const to = (a: HTMLElement | null, instant = false) => {
      if (!a) {
        gsap.to(ind, { opacity: 0, duration: 0.2, overwrite: true });
        return;
      }
      const pad = parseFloat(getComputedStyle(a).paddingLeft);
      const vars = {
        x: a.getBoundingClientRect().left - list.getBoundingClientRect().left + pad,
        scaleX: (a.offsetWidth - pad * 2) / 100,
        opacity: 1,
      };
      const visible = Number(gsap.getProperty(ind, 'opacity')) > 0.05;
      gsap.killTweensOf(ind);
      if (instant || !visible) gsap.set(ind, vars);
      else gsap.to(ind, { ...vars, duration: 0.4, ease: 'expo.out' });
    };
    list.classList.add('has-ind');
    document.fonts.ready.then(() => to(current, true));
    window.addEventListener('resize', () => to(current, true));
    links.forEach((a) => a.addEventListener('pointerenter', () => to(a)));
    list.addEventListener('pointerleave', () => to(current));
  }
}
