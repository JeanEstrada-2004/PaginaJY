// Coreografía de la portada. Tres momentos: la portada con el Ecosistema J&Y (su 3D
// está en scripts/ecosistema),
// el hospital 3D (componente aparte: Hospital3D.astro) y el mapa se expande solo desde
// Arequipa. Todo lo demás solo aparece con suavidad.
import { gsap, ScrollTrigger, motionOk } from './chrome';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));
const headerH = () => $('[data-header]')?.offsetHeight ?? 76;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/* ---------- 1. Portada: el texto entra con suavidad; el titular queda fijo (es lo
   primero que se pinta) y el Ecosistema 3D tiene su propia entrada ---------- */
function hero() {
  if (!motionOk) return;
  gsap.from($$('[data-hero-fade]'), { opacity: 0, y: 16, duration: 0.9, ease: 'expo.out', stagger: 0.08, delay: 0.1 });
}

/* ---------- 1b. La banda del hospital se abre hasta ocupar todo el ancho ---------- */
function openBand() {
  if (!motionOk) return;
  gsap.fromTo(
    '.h3d',
    { clipPath: 'inset(0px 4% 0px 4% round 28px)' },
    {
      clipPath: 'inset(0px 0% 0px 0% round 0px)',
      ease: 'none',
      scrollTrigger: { trigger: '.h3d', start: 'top bottom', end: 'top 12%', scrub: true },
    },
  );
}

/* ---------- 1c. Profundidad: las fotos se deslizan dentro de su marco ---------- */
function depth() {
  if (!motionOk) return;
  $$('.fp .pc__media').forEach((m) => {
    const img = $('img', m);
    if (!img) return;
    img.style.scale = '1.14';
    gsap.fromTo(
      img,
      { '--par': '-5%' },
      { '--par': '5%', ease: 'none', scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom top', scrub: true } },
    );
    img.style.translate = '0 var(--par)';
  });
}

/* ---------- 3. Mapa: la onda sale de Arequipa; luego mapa y lista se responden ---------- */
function map() {
  const root = $('[data-map]');
  const svg = root && $<SVGSVGElement>('[data-map-svg]', root);
  const wave = root && $<SVGCircleElement>('[data-map-wave]', root);
  const ring = root && $<SVGCircleElement>('[data-map-ring]', root);
  if (!root || !svg || !wave || !ring) return;
  const items = $$('[data-map-item]', root);
  const regions = $$<SVGPathElement>('[data-dep-key]', root);
  const pins = $$<SVGGElement>('[data-pin]', root);
  const routes = $$<SVGPathElement>('[data-route]', root);
  const labels = $$<SVGTextElement>('[data-label]', root);
  const panels = $$('[data-panel]', root);
  const panel = $('[data-map-panel]', root)!;
  root.classList.add('is-ready');

  /* Interacción: lo señalado manda; si no hay nada señalado, queda lo elegido con clic */
  let hover: string | null = null;
  let selected: string | null = null;
  const marks: [Element[], string][] = [
    [items, 'mapItem'],
    [$$('[data-fill]', root), 'fill'],
    [pins, 'pin'],
    [routes, 'route'],
    [$$('[data-pulse]', root), 'pulse'],
    [labels, 'label'],
  ];
  const paint = () => {
    const key = hover ?? selected;
    root.classList.toggle('has-hot', !!key);
    marks.forEach(([els, attr]) =>
      els.forEach((el) => el.classList.toggle('is-hot', !!key && (el as HTMLElement).dataset[attr] === key)),
    );
    panels.forEach((p) => p.classList.toggle('is-on', p.dataset.panel === (key ?? '')));
  };
  const enter = (key: string | null) => {
    if (key === hover) return;
    hover = key;
    paint();
  };
  const choose = (key: string) => {
    selected = selected === key ? null : key;
    panel.setAttribute('aria-live', 'polite');
    items.forEach((i) => $('button', i)!.setAttribute('aria-pressed', String(i.dataset.mapItem === selected)));
    paint();
  };
  const bind = (el: Element, key: string) => {
    el.addEventListener('pointerenter', (e) => (e as PointerEvent).pointerType === 'mouse' && enter(key));
    el.addEventListener('click', () => choose(key));
  };
  items.forEach((i) => {
    const key = i.dataset.mapItem!;
    const b = $('button', i)!;
    bind(b, key);
    b.addEventListener('focus', () => b.matches(':focus-visible') && enter(key));
    b.addEventListener('blur', () => enter(null));
  });
  regions.forEach((r) => {
    bind(r, r.dataset.depKey!);
    r.addEventListener('pointerleave', () => enter(null));
  });
  pins.forEach((p) => {
    bind(p, p.dataset.pin!);
    p.addEventListener('pointerleave', () => enter(null));
  });
  $('[data-map-list]', root)?.addEventListener('pointerleave', () => enter(null));

  /* Expansión: corre sola una vez. La onda y la punta de cada ruta avanzan juntas */
  if (!motionOk) return;
  const D = (el: Element) => Number((el as HTMLElement).dataset.d);
  const dOf = new Map(items.map((i) => [i.dataset.mapItem!, D(i)]));
  const draw = (r: number) => {
    wave.setAttribute('r', String(r));
    ring.setAttribute('r', String(r));
    routes.forEach((p) => (p.style.strokeDashoffset = String(1 - clamp01(r / D(p)))));
    pins.forEach((p) => p.classList.toggle('is-reached', r >= D(p)));
    items.forEach((i) => i.classList.toggle('is-reached', r >= D(i)));
    labels.forEach((l) => l.classList.toggle('is-reached', r >= dOf.get(l.dataset.label!)!));
  };
  routes.forEach((p) => (p.style.strokeDasharray = '1'));
  root.classList.add('is-armed');
  draw(0);
  items.forEach((i) => i.classList.remove('is-reached'));
  const pulse = $('.home__pulse', root);
  gsap.set(pulse, { scale: 0.3, opacity: 0 });

  const front = { r: 0 };
  ScrollTrigger.create({
    trigger: svg,
    start: 'top 72%',
    once: true,
    onEnter: () =>
      gsap
        .timeline()
        .to(pulse, { scale: 1, opacity: 1, duration: 0.6, ease: 'expo.out' }, 0)
        .fromTo(ring, { opacity: 0 }, { opacity: 0.7, duration: 0.3 }, 0.25)
        .to(front, { r: 760, duration: 2.6, ease: 'power1.inOut', onUpdate: () => draw(front.r) }, 0.25)
        .to(ring, { opacity: 0, duration: 0.9 }, 1.6)
        .add(() => {
          draw(1200);
          routes.forEach((p) => (p.style.strokeDasharray = 'none'));
          root.classList.remove('is-armed');
        }),
  });
}

hero();
openBand();
depth();
map();
window.addEventListener('load', () => ScrollTrigger.refresh());
