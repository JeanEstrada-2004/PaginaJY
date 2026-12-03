// Laboratorio del hospital 3D: inicia la misma sección que el Home (cargador +
// montaje) y le agrega el panel de pruebas. Nada de esto se publica.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import glbOriginal from '../../assets/hospital-3d/hospital_jy.glb?url';
import { iniciar } from './cargador';
import { METADATOS, type Montaje } from './montaje';
import { SISTEMAS } from './sistemas';
import { N_ETAPAS } from './etapas';
import type { Nivel } from './calidad';
import type { Tono } from './escena';

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string) => Array.from(document.querySelectorAll<T>(s));

const seccion = $('[data-h3d]');
const params = new URLSearchParams(location.search);
const usarOriginal = params.get('glb') === 'original';
const nivelForzado = (params.get('nivel') as Nivel | null) ?? undefined;
const tCarga = performance.now();
let descarga = 0;

iniciar(seccion, {
  inmediato: true,
  glb: usarOriginal ? glbOriginal : undefined,
  nivel: nivelForzado,
  onProgreso: (f) => (descarga = f),
  alMontar: (m) => panel(m, performance.now() - tCarga),
});

function panel(m: Montaje, msMontaje: number) {
  const { escena, modelo, animacion, direccion, recorrido: rec } = m;
  const lienzo = escena.lienzo;
  const contenedor = escena.contenedor;
  const stats = $('[data-stats]');
  $<HTMLSelectElement>('[data-glb]').value = usarOriginal ? 'original' : 'web';
  $<HTMLSelectElement>('[data-perfil]').value = m.perfil.nivel;
  $<HTMLInputElement>('[data-ao]').checked = escena.ao;

  // El modelo sin agrupar se agrega a la escena solo aquí (comparación)
  modelo.original.visible = false;
  modelo.original.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
  });
  escena.scene.add(modelo.original);

  // Llamadas de dibujo antes y después de agrupar: todo visible, sin sombra
  const medir = (antes: boolean) => {
    animacion.aplicar(N_ETAPAS);
    escena.entre(direccion.vistas.general, direccion.vistas.general, 0);
    modelo.original.visible = antes;
    modelo.raiz.visible = !antes;
    escena.renderer.shadowMap.needsUpdate = true;
    escena.renderer.render(escena.scene, escena.camara);
    escena.renderer.shadowMap.needsUpdate = false;
    escena.renderer.info.reset();
    escena.renderer.render(escena.scene, escena.camara);
    return [escena.renderer.info.render.calls, escena.renderer.info.render.triangles];
  };
  const [antes, trisAntes] = medir(true);
  const [despues, trisDespues] = medir(false);
  modelo.original.visible = false;
  modelo.raiz.visible = true;
  rec.refrescar();
  escena.sombra();

  let cuadros = 0;
  let sombras = 0;
  let ultimoMs = 0;
  let fps = '';
  let recorridoMedido = '';
  let costo = '';
  const sombraOrig = escena.sombra.bind(escena);
  escena.sombra = () => {
    sombras++;
    sombraOrig();
  };
  let ultimoPintado = 0;
  escena.alDibujar = (ms) => {
    cuadros++;
    ultimoMs = ms;
    const t = performance.now();
    if (t - ultimoPintado > 200) {
      ultimoPintado = t;
      pintarStats();
    }
  };
  const mem = () => {
    const p = (performance as any).memory;
    return p ? `${(p.usedJSHeapSize / 1e6).toFixed(0)} MB JS` : '–';
  };
  function pintarStats() {
    const i = escena.renderer.info;
    const mt = modelo.metricas;
    const filas: [string, string][] = [
      ['Etapa · s', `${Math.min(9, Math.floor(rec.s) + 1)} · ${rec.s.toFixed(2)}`],
      ['Perfil (inicial → elegido)', `${m.medicion.nivelInicial} → ${m.perfil.nivel}`],
      ['Cuadro medido al preparar', `${m.medicion.msPrimerCuadro.toFixed(2)} ms`],
      ['Llamadas de dibujo', String(i.render.calls)],
      ['Triángulos dibujados', i.render.triangles.toLocaleString('es-PE')],
      ['Programas (shaders)', String(i.programs?.length ?? '–')],
      ['Sin sombra, todo visible: antes → después', `${antes} → ${despues}`],
      ['Triángulos antes → después', `${trisAntes} → ${trisDespues}`],
      ['Cuadros dibujados · sombras', `${cuadros} · ${sombras}`],
      ['Último cuadro (CPU)', `${ultimoMs.toFixed(1)} ms`],
      ['GLB', `${usarOriginal ? 'original' : 'Meshopt'} · ${(mt.bytes / 1e6).toFixed(2)} MB`],
      ['Descarga · lectura · agrupado', `${Math.round(mt.msDescarga)} · ${Math.round(mt.msDecodificado)} · ${Math.round(mt.msProcesado)} ms`],
      ['Compilación · montaje total', `${Math.round(m.medicion.msCompilacion)} · ${Math.round(msMontaje)} ms`],
      ['Memoria', mem()],
      ['DPR · lienzo', `${escena.renderer.getPixelRatio().toFixed(2)} · ${lienzo.width}×${lienzo.height}`],
    ];
    if (descarga && descarga < 1) filas.push(['Descarga', `${Math.round(descarga * 100)} %`]);
    if (fps) filas.push(['FPS girando', fps]);
    if (recorridoMedido) filas.push(['Recorrido completo', recorridoMedido]);
    if (costo) filas.push(['Costo por cuadro (GPU+CPU)', costo]);
    stats.innerHTML = filas.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  }
  $('[data-avisos]').innerHTML = m.avisos.length
    ? m.avisos.map((a) => `<li>${a}</li>`).join('')
    : '<li style="color:#8cc63f">Modelo y redes validados: 13 SYS, 2 ROOM, 32 rutas conectadas</li>';

  /* Recorrido */
  const progreso = $<HTMLInputElement>('[data-progreso]');
  const salida = $('[data-s]');
  rec.op.alterado = () => {
    salida.textContent = rec.s.toFixed(2);
    if (rec.modo === 'scroll') progreso.value = String(rec.s);
    leerCamara();
  };
  const modo = (x: 'scroll' | 'manual') => {
    rec.modoActual = x;
    $$<HTMLInputElement>('[data-modo]').forEach((r) => (r.checked = r.value === x));
  };
  $$<HTMLInputElement>('[data-modo]').forEach((r) => r.addEventListener('change', () => modo(r.value as 'scroll' | 'manual')));
  $$('[data-ir-etapa]').forEach((b) => b.addEventListener('click', () => rec.irA(Number(b.dataset.irEtapa) + 0.97)));
  progreso.addEventListener('input', () => {
    if (rec.modo === 'scroll') modo('manual');
    rec.irA(Number(progreso.value));
  });
  $<HTMLInputElement>('[data-suave]').addEventListener('change', (e) => (rec.suavizar = (e.target as HTMLInputElement).checked));
  $$('[data-estado]').forEach((b) =>
    b.addEventListener('click', () => {
      modo('manual');
      rec.irA(Number(b.dataset.estado));
    }),
  );

  /* Composición */
  $<HTMLInputElement>('[data-composicion]').addEventListener('change', (e) => {
    direccion.composicion = (e.target as HTMLInputElement).checked;
    rec.refrescar();
  });
  $<HTMLInputElement>('[data-encuadres]').addEventListener('change', (e) => {
    direccion.verEncuadres = (e.target as HTMLInputElement).checked;
    rec.refrescar();
  });

  /* Sistemas forzados (sobre el guion) */
  const forzar = (id: string, v: boolean | undefined) => {
    if (v === undefined) animacion.forzado.delete(id);
    else animacion.forzado.set(id, v);
    $<HTMLInputElement>(`[data-sis="${id}"]`).checked = !!v;
  };
  $$<HTMLInputElement>('[data-sis]').forEach((c) =>
    c.addEventListener('change', () => {
      forzar(c.dataset.sis!, c.checked);
      rec.refrescar();
    }),
  );
  $('[data-sis-todos]').addEventListener('click', () => {
    SISTEMAS.forEach(([id]) => forzar(id, true));
    rec.refrescar();
  });
  $('[data-sis-ninguno]').addEventListener('click', () => {
    SISTEMAS.forEach(([id]) => forzar(id, false));
    rec.refrescar();
  });
  $('[data-sis-guion]').addEventListener('click', () => {
    SISTEMAS.forEach(([id]) => forzar(id, undefined));
    rec.refrescar();
  });

  /* Cámara */
  let controles: OrbitControls | null = null;
  const seguirGuion = () => {
    rec.camaraLibre = false;
    if (controles) controles.enabled = false;
    $<HTMLInputElement>('[data-orbita]').checked = false;
    contenedor.removeAttribute('data-lenis-prevent');
    rec.refrescar();
  };
  $$('[data-vista]').forEach((b) =>
    b.addEventListener('click', () => {
      rec.camaraLibre = true;
      const v = b.dataset.vista!;
      if (v === 'blender') {
        const c = METADATOS.camera_general;
        escena.comoBlender(new THREE.Vector3(...c.position), new THREE.Vector3(...c.target), c.ortho_scale_blender);
        return;
      }
      escena.ir(direccion.vistas[v], 900);
    }),
  );
  $('[data-cam-guion]').addEventListener('click', seguirGuion);
  $<HTMLInputElement>('[data-orbita]').addEventListener('change', (e) => {
    const si = (e.target as HTMLInputElement).checked;
    if (!si) return seguirGuion();
    rec.camaraLibre = true;
    // mientras se explora, la rueda del mouse no desplaza la página
    contenedor.setAttribute('data-lenis-prevent', '');
    if (!controles) {
      controles = new OrbitControls(escena.camara, lienzo);
      controles.addEventListener('change', () => {
        escena.objetivo.copy(controles!.target);
        escena.pedir();
        leerCamara();
      });
    }
    escena.camara.clearViewOffset();
    controles.target.copy(escena.objetivo);
    controles.enabled = true;
  });
  function leerCamara() {
    const d = escena.camara.position.clone().sub(escena.objetivo);
    const dist = d.length();
    $('[data-cam]').textContent = `azimut ${THREE.MathUtils.radToDeg(Math.atan2(d.x, d.z)).toFixed(1)}° · elevación ${THREE.MathUtils.radToDeg(Math.asin(d.y / dist)).toFixed(1)}° · distancia ${dist.toFixed(1)}`;
  }

  /* Imagen y calidad */
  $<HTMLSelectElement>('[data-tono]').addEventListener('change', (e) => (escena.tono = (e.target as HTMLSelectElement).value as Tono));
  $<HTMLInputElement>('[data-expo]').addEventListener('input', (e) => (escena.exposicion = Number((e.target as HTMLInputElement).value)));
  $<HTMLSelectElement>('[data-perfil]').addEventListener('change', (e) => {
    m.cambiarPerfil((e.target as HTMLSelectElement).value as Nivel);
    $<HTMLInputElement>('[data-ao]').checked = escena.ao;
  });
  $<HTMLSelectElement>('[data-glb]').addEventListener('change', (e) => {
    const u = new URL(location.href);
    if ((e.target as HTMLSelectElement).value === 'original') u.searchParams.set('glb', 'original');
    else u.searchParams.delete('glb');
    location.href = u.toString();
  });
  $<HTMLInputElement>('[data-sombras]').addEventListener('change', (e) => {
    escena.sol.castShadow = (e.target as HTMLInputElement).checked;
    escena.sombra();
  });
  $<HTMLInputElement>('[data-ao]').addEventListener('change', (e) => (escena.aoActivo = (e.target as HTMLInputElement).checked));
  $<HTMLInputElement>('[data-comparar]').addEventListener('change', (e) =>
    seccion.classList.toggle('is-comparar', (e.target as HTMLInputElement).checked),
  );
  $<HTMLInputElement>('[data-original]').addEventListener('change', (e) => {
    const si = (e.target as HTMLInputElement).checked;
    modelo.original.visible = si;
    modelo.raiz.visible = !si;
    escena.sombra();
  });

  /* Mediciones */
  const intervalos = (lista: number[]) => {
    lista.shift();
    const media = lista.reduce((a, b) => a + b, 0) / lista.length;
    const p95 = [...lista].sort((a, b) => b - a)[Math.floor(lista.length * 0.05)];
    return `${(1000 / media).toFixed(0)} FPS (p95 ${p95.toFixed(1)} ms)`;
  };
  $('[data-costo]').addEventListener('click', () => {
    costo = `${escena.costo(60).toFixed(2)} ms (${escena.ao ? 'con' : 'sin'} AO, ${lienzo.width}×${lienzo.height})`;
    pintarStats();
    escena.pedir();
  });
  $('[data-fps]').addEventListener('click', () => {
    rec.camaraLibre = true;
    const t0 = performance.now();
    const base = escena.camara.position.clone().sub(escena.objetivo);
    const tiempos: number[] = [];
    let previo = t0;
    const g = (t: number) => {
      tiempos.push(t - previo);
      previo = t;
      const k = (performance.now() - t0) / 4000;
      escena.camara.position.copy(escena.objetivo).add(base.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(k * Math.PI * 2) * 0.35));
      escena.camara.lookAt(escena.objetivo);
      if (k < 1) return true;
      fps = intervalos(tiempos);
      escena.ganchos.delete(g);
      seguirGuion();
      setTimeout(pintarStats, 50);
      return false;
    };
    escena.ganchos.add(g);
    escena.pedir();
  });
  // Recorre las 9 etapas en 9 s en modo inspección, dibujando cada cuadro
  $('[data-medir-recorrido]').addEventListener('click', () => {
    modo('manual');
    const suave = rec.suavizar;
    rec.suavizar = false;
    const t0 = performance.now();
    const tiempos: number[] = [];
    let previo = t0;
    let peorCpu = 0;
    const alDibujar = escena.alDibujar;
    escena.alDibujar = (ms) => {
      peorCpu = Math.max(peorCpu, ms);
      alDibujar?.(ms);
    };
    const g = (t: number) => {
      tiempos.push(t - previo);
      previo = t;
      const k = Math.min(1, (performance.now() - t0) / 9000);
      rec.irA(k * N_ETAPAS);
      if (k < 1) return true;
      recorridoMedido = `${intervalos(tiempos)} · CPU máx ${peorCpu.toFixed(1)} ms`;
      escena.alDibujar = alDibujar;
      rec.suavizar = suave;
      escena.ganchos.delete(g);
      setTimeout(pintarStats, 50);
      return false;
    };
    rec.irA(0, true);
    escena.ganchos.add(g);
    escena.pedir();
  });

  pintarStats();
  (window as any).__lab = { montaje: m, escena, modelo, animacion, direccion, recorrido: rec };
}
