// Fondos vivos. Se usan poniendo data-fondo="nombre" en cualquier sección:
//   fibra     haz de fibra óptica (portada)
//   red       nodos que se enlazan (hospital)
//   circuito  trazas del logo (demás secciones azules)
//   relieve   curvas de nivel (guardado para más adelante)
//   puntos    campo de puntos (guardado para más adelante)
// Con data-fondo-tono="claro" se dibuja para fondo blanco. El lienzo queda fijo en
// pantalla en las secciones altas, solo se anima mientras se ve, y con «reducir
// movimiento» queda quieto.

export type Nombre = 'fibra' | 'red' | 'circuito' | 'relieve' | 'puntos';
type Tono = { linea: string; luz: string; nucleo: string; nodo: string; papel: string; fuerza: number };
type Escena = { w: number; h: number; tono: Tono; ligero: boolean; semilla: number };
/** Cursor suavizado: k va de 0 (fuera) a 1 (dentro). */
type Cursor = { x: number; y: number; k: number };
type Dibujo = (g: CanvasRenderingContext2D, t: number, m: Cursor, impulso: number, quieto: boolean) => void;

const OSCURO: Tono = { linea: '169,183,204', luz: '240,138,95', nucleo: '255,236,226', nodo: '140,198,63', papel: '#0f2240', fuerza: 1 };
const CLARO: Tono = { linea: '30,79,145', luz: '208,103,63', nucleo: '184,74,28', nodo: '140,198,63', papel: '#ffffff', fuerza: 1.15 };

const azar = (s: number) => () => {
  s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909);
  s ^= s >>> 16;
  return (s >>> 0) / 4294967296;
};
const haloDe = (g: CanvasRenderingContext2D, m: Cursor, r: number, color: string, a: number) => {
  const q = g.createRadialGradient(m.x, m.y, 0, m.x, m.y, r);
  q.addColorStop(0, `rgba(${color},${a})`);
  q.addColorStop(1, `rgba(${color},0)`);
  return q;
};

/* ---------- Fibra óptica: un haz que se junta y se abre; el cursor separa las fibras ---------- */
function fibra({ w, h, tono, ligero, semilla }: Escena): Dibujo {
  const R = azar(semilla);
  const N = ligero ? 18 : 50;
  const paso = ligero ? 26 : 20;
  // en computadora el haz cruza a media altura; en celular, por debajo del texto
  const [base, sube, abre, curva] = ligero ? [0.87, 0.3, 1.9, 1.25] : [0.55, 0.16, 2.5, 1.12];
  const [cintura, grosor, suave] = ligero ? [0.36, 0.13, 0] : [0.41, 0.03, 0.06];
  const brillo = ligero ? 1 : 1.45;
  const L = Array.from({ length: N }, (_, i) => ({ i, f: (i - N / 2) / N, o: R() * 20, v: 0.06 + R() * 0.08, pulso: R() < 0.42 }));
  const Y = (l: (typeof L)[number], x: number, t: number, m: Cursor) => {
    const u = x / w;
    let y =
      h * (base - sube * Math.max(0, u - 0.3) ** 1.4 - 0.06 * Math.sin(u * 5)) +
      l.f * h * (grosor + abre * Math.hypot(u - cintura, suave) ** curva) +
      15 * Math.sin(u * 7 + t * 0.35 + l.i * 0.22) * (0.3 + u);
    if (m.k > 0.01) {
      const dy = y - m.y;
      const d = Math.hypot(x - m.x, dy);
      // empuje continuo: las fibras se apartan sin quebrarse
      if (d < 240) y += (dy / Math.sqrt(dy * dy + 900)) * m.k * 30 * (1 - d / 240) ** 2;
    }
    return y;
  };
  return (g, t, m, _impulso, quieto) => {
    const centro = new Path2D();
    const borde = new Path2D();
    const todas = new Path2D();
    L.forEach((l) => {
      const p = new Path2D();
      for (let x = -paso; x <= w + paso; x += paso) {
        const y = Y(l, x, t, m);
        if (x < 0) p.moveTo(x, y);
        else p.lineTo(x, y);
      }
      (Math.abs(l.f) < 0.25 ? centro : borde).addPath(p);
      todas.addPath(p);
    });
    g.lineWidth = 1.1;
    g.strokeStyle = `rgba(${tono.linea},${0.17 * brillo * tono.fuerza})`;
    g.stroke(borde);
    g.strokeStyle = `rgba(${tono.linea},${0.28 * brillo * tono.fuerza})`;
    g.stroke(centro);
    if (m.k > 0.01) {
      g.globalAlpha = m.k;
      g.lineWidth = 1.5;
      g.strokeStyle = haloDe(g, m, 280, tono.luz, 0.85);
      g.stroke(todas);
      g.globalAlpha = 1;
    }
    if (quieto) return;
    L.forEach((l) => {
      if (!l.pulso) return;
      const u = (t * l.v + l.o) % 1.5;
      if (u > 1.1) return;
      for (let k = 0; k < 14; k++) {
        const x = u * w - k * 6;
        g.fillStyle = `rgba(${k ? tono.luz : tono.nucleo},${0.85 * (1 - k / 14)})`;
        g.beginPath();
        g.arc(x, Y(l, x, t, m), 1.8 * (1 - k / 22), 0, 7);
        g.fill();
      }
    });
  };
}

/* ---------- Red: nodos que flotan, se enlazan entre sí y con el cursor ---------- */
function red({ w, h, tono, ligero, semilla }: Escena): Dibujo {
  const R = azar(semilla);
  const N = Math.min(ligero ? 44 : 120, Math.round((w * h) / 9500));
  const alcance = ligero ? 105 : 132;
  const P = Array.from({ length: N }, () => ({ x: R() * w, y: R() * h, a: R() * 6.28, v: 5 + R() * 7, lima: R() < 0.12 }));
  let antes = 0;
  return (g, t, m, impulso, quieto) => {
    const dt = quieto ? 0 : Math.min(0.05, t - antes) * (1 + impulso * 5);
    antes = t;
    P.forEach((p) => {
      p.x += Math.cos(p.a) * p.v * dt;
      p.y += Math.sin(p.a) * p.v * dt;
      if (p.x < -20) p.x = w + 20;
      else if (p.x > w + 20) p.x = -20;
      if (p.y < -20) p.y = h + 20;
      else if (p.y > h + 20) p.y = -20;
    });
    // enlaces, agrupados por intensidad para dibujarlos en pocas pasadas
    const grupos = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const dx = P[i].x - P[j].x;
        const dy = P[i].y - P[j].y;
        const d2 = dx * dx + dy * dy;
        if (d2 > alcance * alcance) continue;
        const b = grupos[Math.min(3, Math.floor((1 - Math.sqrt(d2) / alcance) * 4))];
        b.moveTo(P[i].x, P[i].y);
        b.lineTo(P[j].x, P[j].y);
      }
    }
    g.lineWidth = 1;
    grupos.forEach((b, i) => {
      g.strokeStyle = `rgba(${tono.linea},${(0.05 + i * 0.075) * tono.fuerza})`;
      g.stroke(b);
      // al bajar por la página la red se energiza
      if (impulso > 0.03) {
        g.strokeStyle = `rgba(${tono.luz},${impulso * (0.1 + i * 0.12)})`;
        g.stroke(b);
      }
    });
    if (m.k > 0.01) {
      g.globalAlpha = m.k;
      g.lineWidth = 1.3;
      g.strokeStyle = haloDe(g, m, 290, tono.luz, 0.9);
      grupos.forEach((b) => g.stroke(b));
      g.globalAlpha = 1;
    }
    P.forEach((p) => {
      const k = m.k * Math.max(0, 1 - Math.hypot(p.x - m.x, p.y - m.y) / 250);
      if (k > 0.02) {
        g.strokeStyle = `rgba(${tono.luz},${k * 0.85})`;
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(m.x, m.y);
        g.lineTo(p.x, p.y);
        g.stroke();
      }
      g.fillStyle = tono.papel;
      g.strokeStyle = k > 0.05 ? `rgb(${tono.luz})` : p.lima ? `rgba(${tono.nodo},.75)` : `rgba(${tono.linea},.5)`;
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(p.x, p.y, 3 + k * 1.6, 0, 7);
      g.fill();
      g.stroke();
    });
  };
}

/* ---------- Circuito: las trazas del logo, con señales que llegan a sus nodos ---------- */
function circuito({ w, h, tono, ligero, semilla }: Escena): Dibujo {
  const R = azar(semilla);
  type Punto = [number, number];
  const T: Punto[][] = [];
  const gap = 13;
  const cajas: [number, number, number, number][] = [];
  const haces = Math.round((w * h) / (ligero ? 42000 : 34000));
  for (let b = 0, intentos = 0; b < haces && intentos < haces * 14; intentos++) {
    const n = 2 + Math.floor(R() * 3);
    const dir = R() < 0.5 ? 1 : -1;
    const dn = R() < 0.5 ? 1 : -1;
    const x0 = R() * w * 1.2 - w * 0.1;
    const y0 = R() * h;
    const a = 70 + R() * 150;
    const k = 30 + R() * 70;
    const c = 60 + R() * 150;
    // los haces no se pisan entre sí
    const largo = dir * (a + k + c);
    const caja: [number, number, number, number] = [
      Math.min(x0, x0 + largo) - 16,
      Math.min(y0, y0 + dn * k) - 16,
      Math.max(x0, x0 + largo) + 16,
      Math.max(y0, y0 + dn * k) + n * gap + 16,
    ];
    if (cajas.some((q) => caja[0] < q[2] && caja[2] > q[0] && caja[1] < q[3] && caja[3] > q[1])) continue;
    cajas.push(caja);
    b++;
    for (let i = 0; i < n; i++) {
      const y = y0 + i * gap;
      const o = -dn * i * gap * 0.414; // separación pareja también en la diagonal
      T.push([
        [x0, y],
        [x0 + dir * (a + o), y],
        [x0 + dir * (a + o + k), y + dn * k],
        [x0 + dir * (a + k + c - i * 22), y + dn * k],
      ]);
    }
  }
  const largoDe = (p: Punto[]) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  const en = (p: Punto[], d: number): Punto => {
    for (let i = 1; i < p.length; i++) {
      const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      if (d <= l) {
        const f = d / l;
        return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f];
      }
      d -= l;
    }
    return p[p.length - 1];
  };
  const base = new Path2D();
  const anillos = new Path2D();
  T.forEach((p) => {
    p.forEach((q, i) => (i ? base.lineTo(...q) : base.moveTo(...q)));
    anillos.moveTo(p[3][0] + 4.2, p[3][1]);
    anillos.arc(p[3][0], p[3][1], 4.2, 0, 7);
  });
  const S = T.filter((_, i) => i % 3 === 0).map((p) => ({ p, l: largoDe(p), o: R() * 1100, v: 70 + R() * 60 }));
  return (g, t, m, _impulso, quieto) => {
    g.lineWidth = 1.3;
    g.strokeStyle = `rgba(${tono.linea},${0.14 * tono.fuerza})`;
    g.stroke(base);
    g.fillStyle = tono.papel;
    g.lineWidth = 1.6;
    g.strokeStyle = `rgba(${tono.linea},${0.3 * tono.fuerza})`;
    g.fill(anillos);
    g.stroke(anillos);
    if (m.k > 0.01) {
      g.globalAlpha = m.k;
      g.lineWidth = 1.7;
      g.strokeStyle = haloDe(g, m, 300, tono.luz, 0.95);
      g.stroke(base);
      g.lineWidth = 2;
      g.strokeStyle = haloDe(g, m, 320, tono.luz, 1);
      g.fill(anillos);
      g.stroke(anillos);
      g.globalAlpha = 1;
    }
    if (quieto) return;
    S.forEach((s) => {
      const c = (t * s.v + s.o) % (s.l + 420);
      if (c > s.l + 90) return;
      for (let i = 0; i < 16; i++) {
        const d = c - i * 3;
        if (d < 0 || d > s.l) continue;
        const q = en(s.p, d);
        g.fillStyle = `rgba(${tono.luz},${0.75 * (1 - i / 16)})`;
        g.fillRect(q[0] - 1, q[1] - 1, 2, 2);
      }
      if (c > s.l) {
        g.strokeStyle = `rgba(${tono.nodo},${1 - (c - s.l) / 90})`;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(s.p[3][0], s.p[3][1], 4.2, 0, 7);
        g.stroke();
      }
    });
  };
}

/* ---------- Relieve: curvas de nivel; el cursor levanta un cerro (guardado) ---------- */
function relieve({ w, h, tono, ligero }: Escena): Dibujo {
  const C = ligero ? 20 : 14;
  const nx = Math.ceil(w / C) + 2;
  const ny = Math.ceil(h / C) + 2;
  const cerros = [
    [0.16, 0.25, 1.1, 0.2],
    [0.45, 0.8, 0.9, 0.24],
    [0.72, 0.3, 1.35, 0.22],
    [0.93, 0.78, 1.1, 0.2],
    [0.3, 0.62, 0.5, 0.13],
  ];
  const Z = new Float32Array(nx * ny);
  const W = new Float32Array(nx * ny);
  const asp = h / w;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const u = (i * C) / w;
      const v = (j * C) / h;
      let z = 0.18 * Math.sin(u * 11 + v * 4) + 0.14 * Math.sin(v * 9 - u * 6) + 0.07 * Math.sin(u * 27 + v * 15);
      for (const [x, y, a, s] of cerros) z += a * Math.exp(-((u - x) ** 2 + ((v - y) * asp * 1.5) ** 2) / (s * s));
      Z[j * nx + i] = z;
    }
  }
  return (g, t, m) => {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        let z = Z[k] + 0.05 * Math.sin(t * 0.4 + i * 0.07 + j * 0.05);
        if (m.k > 0.01) {
          const d = (i * C - m.x) ** 2 + (j * C - m.y) ** 2;
          if (d < 90000) z += 0.55 * m.k * Math.exp(-d / 15000);
        }
        W[k] = z;
      }
    }
    const fino = new Path2D();
    const grueso = new Path2D();
    for (let lv = 0; lv < 17; lv++) {
      const z = -0.2 + lv * 0.11;
      const p = lv % 4 ? fino : grueso;
      for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          const a = W[j * nx + i];
          const b = W[j * nx + i + 1];
          const c = W[(j + 1) * nx + i + 1];
          const d = W[(j + 1) * nx + i];
          const x = i * C;
          const y = j * C;
          const q: [number, number][] = [];
          if (a < z !== b < z) q.push([x + (C * (z - a)) / (b - a), y]);
          if (b < z !== c < z) q.push([x + C, y + (C * (z - b)) / (c - b)]);
          if (c < z !== d < z) q.push([x + (C * (z - d)) / (c - d), y + C]);
          if (d < z !== a < z) q.push([x, y + (C * (z - a)) / (d - a)]);
          for (let n = 0; n + 1 < q.length; n += 2) {
            p.moveTo(...q[n]);
            p.lineTo(...q[n + 1]);
          }
        }
      }
    }
    g.lineWidth = 1;
    g.strokeStyle = `rgba(${tono.linea},${0.13 * tono.fuerza})`;
    g.stroke(fino);
    g.lineWidth = 1.3;
    g.strokeStyle = `rgba(${tono.linea},${0.26 * tono.fuerza})`;
    g.stroke(grueso);
    if (m.k > 0.01) {
      g.globalAlpha = m.k;
      g.strokeStyle = haloDe(g, m, 270, tono.luz, 0.9);
      g.stroke(fino);
      g.stroke(grueso);
      g.globalAlpha = 1;
    }
  };
}

/* ---------- Puntos: una onda suave los recorre; crecen junto al cursor (guardado) ---------- */
function puntos({ w, h, tono, ligero }: Escena): Dibujo {
  const C = ligero ? 32 : 25;
  const P: [number, number][] = [];
  for (let j = 0; j * C * 0.866 < h + C; j++) {
    for (let i = -1; i * C < w + C; i++) P.push([i * C + (j % 2 ? C / 2 : 0), j * C * 0.866]);
  }
  return (g, t, m) => {
    P.forEach(([x, y]) => {
      const o = Math.max(0, Math.sin(Math.hypot(x - w * 0.8, y - h * 1.1) * 0.008 - t * 0.9)) ** 5;
      const a = (0.17 + 0.3 * o) * tono.fuerza;
      let r = 1.05 + 0.7 * o;
      let k = 0;
      let px = x;
      let py = y;
      if (m.k > 0.01) {
        const d = Math.hypot(x - m.x, y - m.y);
        k = m.k * Math.max(0, 1 - d / 230) ** 1.6;
        r += 2.7 * k;
        if (d) {
          px += ((x - m.x) / d) * k * 9;
          py += ((y - m.y) / d) * k * 9;
        }
      }
      g.fillStyle = k > 0.04 ? `rgba(${tono.luz},${Math.min(1, a + k)})` : `rgba(${tono.linea},${a})`;
      g.beginPath();
      g.arc(px, py, r, 0, 7);
      g.fill();
    });
  };
}

const FONDOS: Record<Nombre, (e: Escena) => Dibujo> = { fibra, red, circuito, relieve, puntos };

/* ---------- Montaje ---------- */
const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const conMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

function montar(sec: HTMLElement, i: number) {
  const crear = FONDOS[sec.dataset.fondo as Nombre];
  if (!crear) return;
  const capa = document.createElement('div');
  capa.className = 'fondo';
  capa.setAttribute('aria-hidden', 'true');
  const lienzo = document.createElement('canvas');
  capa.appendChild(lienzo);
  sec.prepend(capa);
  const g = lienzo.getContext('2d');
  if (!g) return;

  const ligero = !conMouse || window.innerWidth < 800;
  const tono = { ...(sec.dataset.fondoTono === 'claro' ? CLARO : OSCURO) };
  if (sec.dataset.fondoPapel) tono.papel = sec.dataset.fondoPapel;
  let w = 0;
  let h = 0;
  let dibujo: Dibujo | null = null;
  const m: Cursor = { x: -999, y: -999, k: 0 };
  const meta = { x: 0, y: 0, k: 0 };
  let impulso = 0;
  let yPrevio = window.scrollY;
  let visible = false;
  let cuadro = 0;

  const pintar = (ms: number) => {
    g.clearRect(0, 0, w, h);
    dibujo?.(g, ms / 1000, m, impulso, quieto);
  };
  const medir = () => {
    const nw = lienzo.clientWidth;
    const nh = lienzo.clientHeight;
    // en celular la barra del navegador cambia el alto: no se rehace por eso
    if (!nw || !nh || (nw === w && Math.abs(nh - h) < 120)) return;
    w = nw;
    h = nh;
    const d = ligero ? 1 : Math.min(window.devicePixelRatio, 1.5);
    lienzo.width = Math.round(w * d);
    lienzo.height = Math.round(h * d);
    g.setTransform(d, 0, 0, d, 0, 0);
    dibujo = crear({ w, h, tono, ligero, semilla: 77 + i * 31 });
    if (quieto) pintar(0);
  };
  let ultimo = 0;
  const bucle = (ms: number) => {
    cuadro = visible ? requestAnimationFrame(bucle) : 0;
    if (ligero && ms - ultimo < 32) return; // celular: 30 cuadros por segundo
    ultimo = ms;
    const y = window.scrollY;
    impulso += (Math.min(1, Math.abs(y - yPrevio) / 60) - impulso) * 0.12;
    yPrevio = y;
    if (conMouse) {
      const r = lienzo.getBoundingClientRect();
      const dx = meta.x - r.left;
      const dy = meta.y - r.top;
      if (m.k < 0.02) Object.assign(m, { x: dx, y: dy });
      m.x += (dx - m.x) * 0.16;
      m.y += (dy - m.y) * 0.16;
      m.k += (meta.k - m.k) * 0.09;
    } else {
      // sin mouse, una luz pasea sola
      const s = ms / 1000;
      m.x = w * (0.5 + 0.38 * Math.sin(s * 0.31));
      m.y = h * (0.5 + 0.36 * Math.sin(s * 0.23 + 1));
      m.k = 0.55;
    }
    pintar(ms);
  };

  medir();
  new ResizeObserver(medir).observe(lienzo);
  if (quieto) return;
  sec.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    Object.assign(meta, { x: e.clientX, y: e.clientY, k: 1 });
  });
  sec.addEventListener('pointerleave', () => (meta.k = 0));
  new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting;
      if (visible && !cuadro) {
        yPrevio = window.scrollY;
        cuadro = requestAnimationFrame(bucle);
      }
    },
    { rootMargin: '60px' },
  ).observe(sec);
}

document.querySelectorAll<HTMLElement>('[data-fondo]').forEach(montar);
