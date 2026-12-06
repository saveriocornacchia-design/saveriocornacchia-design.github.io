// gallery.js: le card dei progetti entrano con una breve animazione quando arrivano sullo schermo.
//
// Progressive enhancement: le card nascono visibili nell'HTML. Le nascondiamo (per poi farle
// entrare) solo aggiungendo qui una classe alla lista: se questo script non parte, o JavaScript
// è disattivato, la galleria resta completa e leggibile.

import { CONFIG } from './config.js';

const G = CONFIG.gallery;

/** Prepara l'animazione di entrata delle card dentro list (l'elemento .gallery__list). */
export function animateGallery(list) {
  // Chi ha chiesto meno animazioni vede le card subito; senza IntersectionObserver anche.
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!list || reducedMotion || !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver((entries) => {
    // Le card che entrano nello stesso momento (es. una riga intera) arrivano una dopo l'altra.
    let order = 0;
    for (const entry of entries) {
      if (entry.isIntersecting) reveal(entry.target, order++ * G.stagger);
    }
  }, { threshold: G.revealThreshold });

  function reveal(card, delay) {
    observer.unobserve(card); // l'animazione avviene una volta sola
    card.style.setProperty('--delay', `${delay}ms`);
    card.classList.add('card--visible');
  }

  list.classList.add('gallery__list--animated');
  list.querySelectorAll('.card').forEach((card) => observer.observe(card));

  // Chi naviga con Tab può arrivare su una card ancora nascosta: la mostriamo subito.
  list.addEventListener('focusin', (event) => {
    const card = event.target.closest('.card');
    if (card && !card.classList.contains('card--visible')) reveal(card, 0);
  });
}
