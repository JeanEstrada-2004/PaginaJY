// Espera a que el visitante deje de desplazarse un momento. El trabajo pesado
// (armar una escena 3D) se hace entonces, y no a mitad de un scroll, donde se
// notaría como un tirón.
let ultimo = 0;
const marcar = () => (ultimo = performance.now());
for (const ev of ['wheel', 'touchmove', 'scroll', 'keydown']) addEventListener(ev, marcar, { passive: true, capture: true });

export function cuandoQuieto(ms = 350): Promise<void> {
  return new Promise((ok) => {
    const mirar = () => {
      const falta = ms - (performance.now() - ultimo);
      if (falta <= 0) ok();
      else setTimeout(mirar, falta + 16);
    };
    mirar();
  });
}
