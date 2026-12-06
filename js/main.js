// main.js: punto di ingresso. Prepara il canvas, crea stormo, ritmo e aspetto delle cornacchie,
// e fa girare l'unico loop di animazione del sito.
//
// Indirizzi speciali per le prove:
//   ?debug             → pannello con fps e misure dei criteri di accettazione
//   ?debug&boids=1500  → numero di cornacchie fisso invece di quello scelto dall'area (test di carico)
//   ?debug&flight=3    → volo libero di 3 s invece di 15-25 s: il ciclo del logo si vede più spesso
//   ?debug=points      → vista della Fase 2: i punti del logo, senza stormo

import { CONFIG } from './config.js';
import { sampleLogoPoints } from './logo-target.js';
import { createFlock, resizeFlock, computeFlockForces, integrateFlock } from './boids.js';
import { createRhythm, resizeRhythm, updateRhythm } from './rhythm.js';
import { createFormation, setLogoBox, resetFormation, updateFormation } from './formation.js';
import { applyGatherForces } from './gather.js';
import {
  createCrowLook, advanceWings, drawFlock, drawLogoPoints, createVeilGradient, drawTextVeils,
} from './renderer.js';
import { createDebugPanel, updateDebugPanel, drawDebugPanel } from './debug.js';
import { createScrollFade } from './scroll.js';
import { animateGallery } from './gallery.js';

const MAX_TEST_BOIDS = 5000; // limite di ?boids=, per non bloccare il browser per un errore di battitura
const MAX_TEST_FLIGHT = 600; // s, limite di ?flight=

const params = new URLSearchParams(window.location.search);
const debug = params.has('debug');
const showPoints = params.get('debug') === 'points';
// Numero di cornacchie chiesto con ?debug&boids=N; 0 = sceglierlo in base all'area della hero.
const requestedBoids = debug && params.has('boids') ? parseCount(params.get('boids'), 0) : 0;
// Durata del volo libero: fissa con ?debug&flight=N, altrimenti quella casuale di config.js.
const testFlight = debug && params.has('flight') ? parseSeconds(params.get('flight')) : 0;
const flightRange = testFlight > 0
  ? { min: testFlight, max: testFlight }
  : CONFIG.formation.flightDuration;

const canvas = document.querySelector('.hero__canvas');
const hero = document.querySelector('.hero');
const logoImage = document.querySelector('.hero__logo');
const title = document.querySelector('.hero__title');
// Testi che devono restare leggibili: dietro ognuno c'è un velo che schiarisce le cornacchie.
const veiledTexts = document.querySelectorAll('.hero__title, .hero__tagline, .hero__cue');
// SQRT2: l'ellisse che contiene un rettangolo ha i semiassi √2 volte i mezzi lati.
const SQRT2 = Math.SQRT2;

// La galleria non dipende dallo stormo: le sue animazioni partono anche se il canvas non c'è.
animateGallery(document.querySelector('.gallery__list'));

start().catch((error) => {
  // Se qualcosa va storto la pagina resta comunque leggibile: logo statico e galleria sono HTML.
  console.warn('Murmuration: animation disabled.', error);
});

async function start() {
  // Senza canvas o senza contesto 2D non facciamo nulla: resta il logo statico.
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  const boidCount = requestedBoids || chooseBoidCount();
  if (showPoints) {
    await showLogoPoints(ctx, boidCount);
    return;
  }
  // Un punto del logo per ogni cornacchia. Se il logo non si carica, l'errore arriva al catch
  // in alto: niente animazione, resta il logo statico.
  const logo = await sampleLogoPoints(CONFIG.logo.url, boidCount, CONFIG.logo);
  startFlock(ctx, logo.points, boidCount);
}

// Quante cornacchie in base all'area della hero (vedi flockSize in config.js).
// Si decide una volta sola: se poi lo schermo cambia (telefono ruotato) il numero resta,
// perché cambiarlo vorrebbe dire ricampionare il logo e ricreare lo stormo a metà volo.
function chooseBoidCount() {
  const { min, max, areaPerBoid } = CONFIG.flockSize;
  const { width, height } = canvas.getBoundingClientRect();
  const count = Math.round((width * height) / areaPerBoid);
  return Math.min(Math.max(count, min), max);
}

function startFlock(ctx, logoPoints, boidCount) {
  // Colori letti una volta sola dal CSS: la palette resta definita solo in base.css.
  const styles = getComputedStyle(document.documentElement);
  const ink = styles.getPropertyValue('--ink').trim();
  const paper = styles.getPropertyValue('--paper').trim();

  let { width, height } = resizeCanvas(canvas, ctx);
  const flock = createFlock(boidCount, width, height);
  const rhythm = createRhythm(width, height);
  const look = createCrowLook(boidCount, ink, paper);
  // Con ?debug&flight=N anche il primo volo dura N secondi.
  const formation = createFormation(
    logoPoints, logoImage, flightRange,
    testFlight > 0 ? flightRange : CONFIG.formation.firstFlightDuration,
  );
  const panel = debug ? createDebugPanel(rhythm, ink, paper) : null;
  const veilGradient = createVeilGradient(ctx, paper);
  const veils = new Float32Array(veiledTexts.length * 4);
  measureVeils(veils);
  measureLogo(formation);
  resetFormation(formation, flock, look); // si parte dal logo fermo

  // L'animazione gira solo se tutte e quattro le condizioni sono vere.
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let motionAllowed = !reducedMotion.matches; // chi ha chiesto meno animazioni vede il logo statico
  let pageVisible = !document.hidden; // scheda del browser in primo piano
  let heroVisible = true; // la hero è almeno in parte sullo schermo
  let flockVisible = true; // lo stormo non è ancora sfumato del tutto con lo scroll

  let frameId = 0; // 0 = loop fermo
  let lastTime = 0; // 0 = primo frame dopo una partenza: nessun tempo trascorso

  function frame(now) {
    // L'unica richiesta di animazione del sito: si prenota il frame successivo.
    frameId = requestAnimationFrame(frame);
    // Secondi dal frame precedente, con un tetto: dopo un blocco lo stormo non "salta".
    const dt = lastTime === 0 ? 0 : Math.min((now - lastTime) / 1000, CONFIG.boids.maxFrameTime);
    lastTime = now;

    updateRhythm(rhythm, dt);
    // Il ciclo del logo decide se le cornacchie volano o restano posate sul logo.
    updateFormation(formation, flock, look, rhythm, dt);
    if (formation.flying) {
      // Forze dello stormo, poi quelle del logo (solo nel ritorno al logo), poi spostamento.
      // Il puntatore non agisce sulle cornacchie: il ciclo procede solo a tempo.
      computeFlockForces(flock, rhythm);
      applyGatherForces(formation, flock, dt);
      integrateFlock(flock, dt, formation.speedLimit);
    }
    advanceWings(look, flock, dt);

    ctx.clearRect(0, 0, width, height);
    drawFlock(ctx, flock, look);
    drawTextVeils(ctx, veils, veiledTexts.length, veilGradient);
    if (panel) {
      updateDebugPanel(panel, dt, flock, rhythm, formation);
      drawDebugPanel(ctx, panel);
    }
  }

  // Accende o spegne il loop in base alle quattro condizioni.
  function updateRunning() {
    const shouldRun = motionAllowed && pageVisible && heroVisible && flockVisible;
    if (shouldRun && frameId === 0) {
      lastTime = 0; // alla ripresa il primo passo è zero: niente balzo in avanti
      frameId = requestAnimationFrame(frame);
    } else if (!shouldRun && frameId !== 0) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
    // Con reduced motion lo stormo sparisce del tutto: resta solo il logo statico, ben visibile.
    // Se poi l'impostazione viene tolta, il ciclo riparte dal logo fermo.
    if (!motionAllowed) {
      ctx.clearRect(0, 0, width, height);
      resetFormation(formation, flock, look);
    }
  }

  reducedMotion.addEventListener('change', (event) => {
    motionAllowed = !event.matches;
    updateRunning();
  });

  // Scheda nascosta (altra scheda, telefono bloccato): pausa, la batteria ringrazia.
  document.addEventListener('visibilitychange', () => {
    pageVisible = !document.hidden;
    updateRunning();
  });

  // Hero fuori dallo schermo (si sta guardando la galleria): pausa.
  new IntersectionObserver((entries) => {
    heroVisible = entries[0].isIntersecting;
    updateRunning();
  }).observe(hero);

  // Allo scroll lo stormo sfuma (scroll.js): quando è del tutto trasparente, pausa.
  flockVisible = createScrollFade(canvas, hero, (visible) => {
    flockVisible = visible;
    updateRunning();
  });

  // Il canvas cambia misura (finestra ridimensionata, telefono ruotato): nuova risoluzione
  // e nuovi limiti per stormo e punto guida, così nessuno resta fuori dallo schermo.
  new ResizeObserver(() => {
    ({ width, height } = resizeCanvas(canvas, ctx));
    resizeFlock(flock, width, height);
    resizeRhythm(rhythm, width, height);
    measureVeils(veils);
    measureLogo(formation);
  }).observe(canvas);

  // I testi possono cambiare misura anche senza che cambi il canvas
  // (per esempio quando il font Inter finisce di caricarsi): rimisuriamo i veli,
  // e anche il logo, che si sposta quando i testi sotto di lui cambiano altezza.
  const textObserver = new ResizeObserver(() => {
    measureVeils(veils);
    measureLogo(formation);
  });
  veiledTexts.forEach((element) => textObserver.observe(element));

  updateRunning();
}

// Calcola centro e semiassi del velo di ogni testo, in pixel CSS del canvas.
// Si chiama solo quando qualcosa cambia misura, mai a ogni frame.
function measureVeils(veils) {
  const canvasBox = canvas.getBoundingClientRect();
  const padding = CONFIG.textVeil.padding;
  veiledTexts.forEach((element, n) => {
    const box = element.getBoundingClientRect();
    veils[n * 4] = box.left - canvasBox.left + box.width / 2;
    veils[n * 4 + 1] = box.top - canvasBox.top + box.height / 2;
    veils[n * 4 + 2] = (box.width / 2 + padding) * SQRT2;
    veils[n * 4 + 3] = (box.height / 2 + padding) * SQRT2;
  });
}

// Riquadro dell'<img> del logo sul canvas, in pixel CSS: lì si posano le cornacchie.
// Misura anche dove comincia il nome, che il logo grande non deve coprire.
// Come per i veli, si chiama solo quando qualcosa cambia misura.
function measureLogo(formation) {
  const canvasBox = canvas.getBoundingClientRect();
  const box = logoImage.getBoundingClientRect();
  const titleTop = title.getBoundingClientRect().top - canvasBox.top;
  setLogoBox(
    formation, box.left - canvasBox.left, box.top - canvasBox.top, box.width, box.height, titleTop,
  );
}

// Adatta la risoluzione interna del canvas alla sua misura sullo schermo.
// Senza questo passaggio il disegno sarebbe sfocato sugli schermi ad alta densità.
// Restituisce la misura in pixel CSS, quella in cui lavorano stormo e disegno.
function resizeCanvas(canvasElement, ctx) {
  const ratio = Math.min(window.devicePixelRatio || 1, CONFIG.canvas.maxDevicePixelRatio);
  const { width, height } = canvasElement.getBoundingClientRect();
  canvasElement.width = Math.round(width * ratio);
  canvasElement.height = Math.round(height * ratio);
  // Da qui in poi disegniamo in pixel CSS: il fattore di scala lo applica il contesto.
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { width, height };
}

// ?debug=points: i punti del logo esattamente sopra il logo statico (vista della Fase 2).
async function showLogoPoints(ctx, boidCount) {
  const logo = await sampleLogoPoints(CONFIG.logo.url, boidCount, CONFIG.logo);
  const ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim();
  // Il logo statico diventa tenue, così i punti si distinguono
  logoImage.style.opacity = '0.15';

  const redraw = () => {
    resizeCanvas(canvas, ctx);
    const canvasBox = canvas.getBoundingClientRect();
    const logoBox = logoImage.getBoundingClientRect();
    const box = {
      left: logoBox.left - canvasBox.left,
      top: logoBox.top - canvasBox.top,
      width: logoBox.width,
      height: logoBox.height,
    };
    drawLogoPoints(ctx, logo.points, box, ink);
  };
  redraw();
  window.addEventListener('resize', redraw);
  console.info(`Murmuration debug: ${logo.points.length / 2} logo points`);
}

// Legge ?flight=N: secondi maggiori di 0 (anche decimali, es. 2.5), al massimo MAX_TEST_FLIGHT.
// Se il valore non è valido restituisce 0, cioè "usa la durata normale".
function parseSeconds(value) {
  const seconds = Number.parseFloat(value);
  return Number.isFinite(seconds) && seconds > 0 ? Math.min(seconds, MAX_TEST_FLIGHT) : 0;
}

// Legge ?boids=N: un numero intero tra 1 e MAX_TEST_BOIDS, altrimenti il valore normale.
function parseCount(value, fallback) {
  const count = Number.parseInt(value, 10);
  return Number.isFinite(count) && count >= 1 ? Math.min(count, MAX_TEST_BOIDS) : fallback;
}
