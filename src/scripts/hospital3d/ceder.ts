// Devuelve el control al navegador entre pasos pesados: el armado del 3D se
// reparte en tareas cortas y el scroll no se traba mientras se prepara.
export const ceder = () =>
  new Promise<void>((ok) => {
    const s = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
    if (s?.yield) s.yield().then(ok);
    else setTimeout(ok, 0);
  });

/** Para bucles largos: cede solo cuando ya se usó el presupuesto (ms) de esta tarea. */
export function presupuesto(ms = 8) {
  let t = performance.now();
  return async () => {
    if (performance.now() - t < ms) return;
    await ceder();
    t = performance.now();
  };
}
