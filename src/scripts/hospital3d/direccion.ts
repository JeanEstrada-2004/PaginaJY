// Hospital 3D · dirección visual.
// Consume la misma posición s que los sistemas (animacion.ts) y decide la
// composición: qué toma de cámara y en qué zona de la pantalla queda el hospital,
// y qué etiquetas se ven. Los textos, velos y progreso los pinta la narrativa
// (narrativa.ts), que también funciona sola cuando no hay 3D.
// Cada movimiento tiene una función (mostrar un ambiente, destacar un equipo,
// liberar espacio para el texto o recuperar el contexto); nada se mueve solo.
// En cada cuadro no se lee el DOM: los tamaños se miden solo al cambiar.
import * as THREE from 'three';
import type { Escena, Vista } from './escena';
import type { Modelo } from './modelo';
import type { Narrativa, Caja2D } from './narrativa';
import { ETIQUETAS, MAX_ETIQUETAS, PLANOS, PLANOS_RETRATO, TOMAS, ZONA_NEUTRA, ZONA_RETRATO, ZONAS, type Plano, type Zona } from './etapas';

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const suave = (v: number) => {
  const k = clamp01(v);
  return k * k * (3 - 2 * k);
};
const entre = (s: number, a: number, b: number) => suave((s - a) / (b - a));

export interface DomEtiquetas {
  /** Capa SVG para las líneas y capa HTML para los rótulos. */
  lineas: SVGSVGElement;
  rotulos: HTMLElement;
  /** Capa para dibujar las zonas de encuadre (solo laboratorio). */
  depuracion?: HTMLElement | null;
}

const choca = (a: Caja2D, b: Caja2D, m = 6) =>
  a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;

export class Direccion {
  /** false = composición anterior (hospital centrado, sin desplazamientos), para comparar. */
  composicion = true;
  /** Dibuja las zonas de encuadre y las cajas de texto (laboratorio). */
  verEncuadres = false;
  /** Etiquetas a la vez (lo fija el perfil de calidad). */
  maxEtiquetas = MAX_ETIQUETAS;
  readonly vistas: Record<string, Vista>;
  readonly vistasRetrato: Record<string, Vista>;
  private anclas: { pos: THREE.Vector3; texto: string; desde: number; hasta: number }[] = [];
  private poolLineas: SVGLineElement[] = [];
  private poolPuntos: SVGCircleElement[] = [];
  private poolRotulos: HTMLElement[] = [];

  constructor(
    readonly escena: Escena,
    modelo: Modelo,
    readonly narrativa: Narrativa,
    readonly dom: DomEtiquetas,
  ) {
    const caja = (p: Plano) =>
      p.caja === 'modelo' ? modelo.caja : new THREE.Box3(new THREE.Vector3(...p.caja[0]), new THREE.Vector3(...p.caja[1]));
    const vista = (p: Plano): Vista => ({ caja: caja(p), azimut: p.azimut, elevacion: p.elevacion, margen: p.margen ?? 1.04 });
    this.vistas = Object.fromEntries(Object.entries(PLANOS).map(([k, p]) => [k, vista(p)]));
    this.vistasRetrato = Object.fromEntries(Object.entries(PLANOS).map(([k, p]) => [k, vista(PLANOS_RETRATO[k] ?? p)]));
    for (const e of ETIQUETAS) {
      const o = modelo.original.getObjectByName(e.malla);
      if (!o) {
        console.warn(`Etiqueta sin malla: ${e.malla}`);
        continue;
      }
      this.anclas.push({ pos: new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()), texto: e.texto, desde: e.desde, hasta: e.hasta });
    }
  }

  aplicar(s: number, camaraLibre = false) {
    this.narrativa.aplicar(s);
    if (!camaraLibre) this.camara(s);
    this.etiquetas(s);
    if (this.verEncuadres) this.depurar();
    else if (this.dom.depuracion?.firstChild) this.dom.depuracion.innerHTML = '';
  }

  /* ---------- Cámara: toma sostenida o tránsito entre tomas ---------- */
  private zonaDe(nombre: keyof typeof ZONAS, etapa: number): Zona {
    if (!this.composicion) return ZONA_NEUTRA;
    // vertical: el hospital ocupa todo el ancho, desde arriba hasta donde empieza el texto
    if (this.narrativa.retrato) return { ...ZONA_RETRATO, y1: this.narrativa.techoTexto(etapa) };
    const z = ZONAS[nombre];
    // con título arriba, el hospital empieza justo debajo del texto medido
    return nombre === 'centroBajo' ? { ...z, y0: Math.max(z.y0, this.narrativa.despeje) } : z;
  }
  private vista(p: string) {
    return this.narrativa.retrato && this.composicion ? this.vistasRetrato[p] : this.vistas[p];
  }
  private camara(s: number) {
    const etapaDe = (d: number) => Math.min(8, Math.floor(d));
    for (let i = 0; i < TOMAS.length; i++) {
      const [d, h, p, z] = TOMAS[i];
      if (s <= h || i === TOMAS.length - 1) {
        const zona = this.zonaDe(z, etapaDe(d));
        if (s >= d || i === 0) return this.escena.entre(this.vista(p), this.vista(p), 0, zona, zona);
        const [dPrev, hPrev, pPrev, zPrev] = TOMAS[i - 1];
        return this.escena.entre(this.vista(pPrev), this.vista(p), (s - hPrev) / (d - hPrev), this.zonaDe(zPrev, etapaDe(dPrev)), zona);
      }
    }
  }

  /* ---------- Etiquetas: pocas, ancladas al equipo y sin taparse ---------- */
  private etiquetas(s: number) {
    const W = this.narrativa.ancho;
    const H = this.narrativa.alto;
    const max = this.narrativa.retrato ? 1 : this.maxEtiquetas;
    const ocupadas: Caja2D[] = [];
    this.narrativa.cajas.forEach((c, i) => c && this.narrativa.opacidades[i] > 0.15 && ocupadas.push(c));
    const visibles: { x: number; y: number; lx: number; ly: number; texto: string; alfa: number; lado: number }[] = [];
    for (const a of this.anclas) {
      if (visibles.length >= max || !this.composicion) break;
      const alfa = entre(s, a.desde, a.desde + 0.05) * (1 - entre(s, a.hasta - 0.05, a.hasta));
      if (alfa < 0.02) continue;
      const p = this.escena.aPantalla(a.pos);
      if (!p || p.x < 24 || p.x > W - 24 || p.y < 24 || p.y > H - 24) continue;
      const ancho = 14 + a.texto.length * 7.4;
      const alto = 28;
      // el rótulo sale hacia arriba y hacia el centro de la pantalla
      const lado = p.x > W / 2 ? -1 : 1;
      const lx = p.x + lado * 46;
      let ly = p.y - 54;
      const caja = (): Caja2D => ({ x: lado > 0 ? lx : lx - ancho, y: ly - alto / 2, w: ancho, h: alto });
      let c = caja();
      if (ocupadas.some((o) => choca(o, c))) {
        ly = p.y + 54; // probar hacia abajo
        c = caja();
        if (ocupadas.some((o) => choca(o, c))) continue;
      }
      if (c.x < 8 || c.x + c.w > W - 8 || c.y < 8 || c.y + c.h > H - 8) continue;
      if (ocupadas.some((o) => choca(o, { x: p.x - 6, y: p.y - 6, w: 12, h: 12 }, 0))) continue; // el equipo bajo un texto
      ocupadas.push(c);
      visibles.push({ x: p.x, y: p.y, lx, ly, texto: a.texto, alfa, lado });
    }
    this.pintarEtiquetas(visibles, W, H);
  }

  private pintarEtiquetas(lista: { x: number; y: number; lx: number; ly: number; texto: string; alfa: number; lado: number }[], W: number, H: number) {
    const { lineas, rotulos } = this.dom;
    const vb = `0 0 ${Math.round(W)} ${Math.round(H)}`;
    if (lineas.getAttribute('viewBox') !== vb) lineas.setAttribute('viewBox', vb);
    const ns = 'http://www.w3.org/2000/svg';
    while (this.poolLineas.length < lista.length) {
      const l = document.createElementNS(ns, 'line');
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('r', '4');
      lineas.append(l, c);
      this.poolLineas.push(l);
      this.poolPuntos.push(c);
      const r = document.createElement('span');
      r.className = 'h3d__rotulo';
      rotulos.append(r);
      this.poolRotulos.push(r);
    }
    this.poolLineas.forEach((l, i) => {
      const e = lista[i];
      const c = this.poolPuntos[i];
      const r = this.poolRotulos[i];
      if (!e) {
        if (l.style.opacity !== '0') l.style.opacity = c.style.opacity = r.style.opacity = '0';
        return;
      }
      const a = e.alfa.toFixed(3);
      l.setAttribute('x1', e.x.toFixed(1));
      l.setAttribute('y1', e.y.toFixed(1));
      l.setAttribute('x2', e.lx.toFixed(1));
      l.setAttribute('y2', e.ly.toFixed(1));
      c.setAttribute('cx', e.x.toFixed(1));
      c.setAttribute('cy', e.y.toFixed(1));
      l.style.opacity = c.style.opacity = r.style.opacity = a;
      if (r.textContent !== e.texto) r.textContent = e.texto;
      // el rótulo se apoya en el extremo de la línea, hacia el lado de la línea
      r.style.transform = `translate(${e.lx.toFixed(1)}px, ${e.ly.toFixed(1)}px) translate(${e.lado > 0 ? '0' : '-100%'}, -50%)`;
    });
  }

  /* ---------- Depuración: zonas de encuadre y cajas de texto ---------- */
  private depurar() {
    const d = this.dom.depuracion;
    if (!d) return;
    const z = this.escena.zona;
    const n = this.narrativa;
    const cajas = n.cajas
      .map((c, i) => (c && n.opacidades[i] > 0.05 ? `<div class="h3d__dep h3d__dep--texto" style="left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px"></div>` : ''))
      .join('');
    d.innerHTML =
      (z
        ? `<div class="h3d__dep" style="left:${z.x0 * 100}%;top:${z.y0 * 100}%;width:${(z.x1 - z.x0) * 100}%;height:${(z.y1 - z.y0) * 100}%"></div>`
        : '') + cajas;
  }
}
