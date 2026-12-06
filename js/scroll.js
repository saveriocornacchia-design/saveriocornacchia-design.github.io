// scroll.js: allo scroll lo stormo sfuma. Più la pagina scende verso la galleria, più il canvas
// diventa trasparente; quando è del tutto trasparente lo dice a main.js, che ferma il loop
// (inutile calcolare e disegnare cornacchie che non si vedono: il telefono risparmia batteria).
//
// Nessun requestAnimationFrame qui: l'opacità si scrive direttamente quando arriva lo scroll.
// Il listener è "passive": il browser non deve aspettarlo per far scorrere la pagina.

import { CONFIG } from './config.js';

/**
 * Collega la dissolvenza allo scroll.
 * onVisibilityChange(visible) viene chiamata solo quando lo stormo passa da visibile a invisibile
 * o viceversa. Restituisce la visibilità iniziale (la pagina può aprirsi già scrollata).
 */
export function createScrollFade(canvas, hero, onVisibilityChange) {
  let heroHeight = hero.offsetHeight; // riletta solo al resize, non a ogni scroll
  let opacity = -1; // ultima opacità scritta: la riscriviamo solo se cambia
  let visible = true;

  // Aggiorna l'opacità; restituisce true se lo stormo è appena apparso o sparito.
  function update() {
    const distance = heroHeight * CONFIG.scroll.fadeDistance;
    const progress = distance > 0 ? Math.min(Math.max(window.scrollY / distance, 0), 1) : 0;
    // Arrotondata al centesimo: scroll minuscoli non riscrivono lo stile di continuo.
    const next = Math.round((1 - progress) * 100) / 100;
    if (next === opacity) return false;
    opacity = next;
    canvas.style.opacity = String(next);
    const wasVisible = visible;
    visible = next > 0;
    return visible !== wasVisible;
  }

  function onScroll() {
    if (update()) onVisibilityChange(visible);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    heroHeight = hero.offsetHeight;
    onScroll();
  });
  update(); // prima lettura: la visibilità iniziale la restituiamo, senza avvisare
  return visible;
}
