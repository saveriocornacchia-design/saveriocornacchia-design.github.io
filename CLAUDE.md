# CLAUDE.md, Murmuration

## Progetto
Murmuration è il sito hub personale di Saverio, pubblicato su GitHub Pages.
- Indirizzo del sito: https://saveriocornacchia-design.github.io/ (sito "utente", alla radice, senza cartella).
- Repo GitHub: `saveriocornacchia-design/saveriocornacchia-design.github.io`. La cartella sul PC resta `murmuration/`.
- "Murmuration" è il nome del progetto. Il sito porta il nome di Saverio: `<title>`, `og:title` e `og:site_name` sono "Saverio Cornacchia".
- Gli indirizzi completi (canonical, `og:url`, `og:image`) partono da https://saveriocornacchia-design.github.io/.

Esperienza utente:
1. All'apertura il logo (cornacchia sfaccettata + monogramma SC, monocromo, `assets/logo.svg`) è fermo e leggibile.
2. Dopo circa 1,5 s il logo esplode in centinaia di cornacchie stilizzate che volano in modo organico (algoritmo boids), alternando calma e scatti.
3. A intervalli lo stormo ricompone il logo in grande, lo tiene qualche secondo, poi lo rimpicciolisce fino al logo fermo; dopo una pausa il ciclo riparte. Il ciclo procede solo a tempo: mouse e dito non agiscono sullo stormo (la fuga dal puntatore è stata provata e tolta nella Fase 4, issue #5).
4. Allo scroll lo stormo si dissolve e appare la galleria dei progetti personali, con card animate.

Il proprietario è principiante: lavorare a fasi, spiegare in italiano cosa si fa e perché, mostrare ogni comando, fermarsi e aspettare "avanti" prima della fase successiva.
Spiegare solo i comandi non ancora usati in questo progetto; per quelli già usati basta elencarli.

## Stack e vincoli tecnici
- HTML, CSS e JavaScript puri. Nessun framework, nessun npm, nessun build step, nessuna libreria da CDN.
- Moduli ES nativi: `<script type="module" src="js/main.js">`, con `import`/`export` tra i file.
- Canvas 2D. Passare a WebGL **solo** se un benchmark misura meno di 50 fps con 800 boid, e documentare la misura nella PR.
- Obiettivo: 60 fps su smartphone di fascia media.
- Rispettare `prefers-reduced-motion`: niente stormo animato, logo mostrato statico, transizioni ridotte al minimo.
- Palette monocroma coerente col logo, con un solo colore d'accento definito nella variabile CSS `--accent` in `css/base.css`:
  blu cobalto `#2350B8`, scelto da Saverio (contrasto 6.5:1). Si usa solo per focus e passaggi del mouse:
  non cambiarlo né usarlo in altri punti senza la sua approvazione.

## Struttura delle cartelle
```
murmuration/              # cartella sul PC; su GitHub il repo è saveriocornacchia-design.github.io
├── index.html            # pagina unica: hero con canvas + galleria
├── CLAUDE.md             # questo file
├── README.md             # presentazione del repo (inglese)
├── css/
│   ├── base.css          # variabili (palette, --accent), reset, tipografia, hero
│   └── gallery.css       # griglia e card della galleria
├── js/
│   ├── main.js           # punto di ingresso: avvia e collega i moduli
│   ├── config.js         # parametri numerici (n. boid, velocità, raggi, tempi)
│   ├── boids.js          # motore dello stormo (regole + griglia spaziale)
│   ├── rhythm.js         # ritmo calma/scatto e punto guida che tiene unito lo stormo
│   ├── renderer.js       # disegno delle cornacchie: sagoma, battito d'ali, profondità
│   ├── debug.js          # pannello ?debug: fps e misure dei criteri di accettazione
│   ├── logo-target.js    # campiona i punti target dal logo SVG
│   ├── formation.js      # ciclo logo ↔ stormo: macchina a stati (quando esplodere, volare, tornare)
│   ├── gather.js         # ritorno al logo: logo grande, punti assegnati, forza arrive e aggancio
│   ├── scroll.js         # dissolvenza dello stormo allo scroll
│   └── gallery.js        # animazioni delle card (IntersectionObserver)
├── assets/
│   ├── logo.svg          # fornito da Saverio, non modificarlo
│   ├── logo-lockup.svg   # cornacchia + monogramma + nome, testo in tracciati (tools/text_to_paths.py)
│   ├── fonts/            # Inter Regular e Medium in woff2 + licenza OFL, ospitati in locale
│   ├── favicon/          # icone generate dal logo + site.webmanifest
│   ├── og-image.png      # anteprima 1200×630 per WhatsApp/LinkedIn
│   └── screenshots/      # anteprime dei progetti, 1600×1000, senza dati personali
└── tools/                # script usati una tantum per generare asset (non usati dal sito)
```

## Convenzioni di codice
- Un file = una responsabilità. Se un file supera circa 200 righe, valutare di dividerlo.
- Commenti nel codice **in italiano**: spiegare il perché, non solo il cosa.
- Testi visibili nel sito (titoli, descrizioni, alt text, aria-label) **in inglese**.
- `const`/`let`, mai `var`. Nomi di variabili e funzioni in inglese, camelCase.
- I numeri "magici" vanno in `js/config.js`, non sparsi nel codice.
- Performance: niente allocazioni dentro il loop di animazione, una sola chiamata a `requestAnimationFrame`, canvas scalato per `devicePixelRatio` con un limite massimo, animazione in pausa quando la pagina non è visibile.
- CSS: variabili per colori e spaziature, approccio mobile-first, preferire `transform`/`opacity` per le animazioni.

### Strumenti per generare asset
- Per generare asset statici (favicon PNG, `og-image.png`) è ammesso uno strumento usato una sola volta, preferibilmente uno script Python nella cartella `tools/`.
- I file generati vengono committati: il sito usa solo il risultato e non dipende mai dallo script, né in locale né su GitHub Pages.
- Preferire la libreria standard di Python. Se serve un pacchetto esterno, dichiararlo in cima allo script e spiegarlo a Saverio prima di installarlo.
- Lo script va commentato in italiano e deve indicare in cima come si esegue.
- Prima di usare uno strumento, spiegare a Saverio quale si usa e perché.

## Come testare in locale
I moduli ES non funzionano aprendo `index.html` con un doppio clic (protocollo `file://`), quindi serve sempre un server statico:
```
python -m http.server 8000 --bind 127.0.0.1
```
Poi aprire http://localhost:8000. Per fermare il server: `Ctrl+C` nel terminale.
`--bind 127.0.0.1` rende il server raggiungibile solo da questo PC: senza, sarebbe aperto a tutta la rete Wi-Fi e Windows chiederebbe di aprire il firewall.

- Contatore fps: aggiungere `?debug` all'URL (http://localhost:8000/?debug).
- Browser delle prove: Microsoft Edge. Strumenti di sviluppo con Ctrl+Maiusc+I (su molti portatili F12 non funziona).
- Spuntare "Disable cache" nella scheda Rete: senza, Edge può usare i file JS vecchi.
- Mobile: emulazione dispositivo (Ctrl+Maiusc+M) → limitazione "fascia media" (CPU 4×), poi ricaricare:
  il numero di cornacchie si decide all'apertura della pagina.
- JavaScript disattivato: Ctrl+Maiusc+P → "Disabilita JavaScript", poi ricaricare: logo fermo e galleria completa.
- Telefono vero: solo sul sito online, dopo la pubblicazione su GitHub Pages. Il server locale non si apre alla rete Wi-Fi.
- Ciclo del logo più frequente per le prove: `?debug&flight=3` (volo libero di 3 s invece di 15-25 s).
- Reduced motion: DevTools → Rendering → "Emulate CSS prefers-reduced-motion: reduce".
- Prima di ogni PR: nessun errore nella Console.

## Regole git
- `main` è sempre funzionante. Dopo la Fase 0 niente commit diretti su `main`.
- Un ramo per fase, con nome `fase-N-descrizione` (es. `fase-2-logo`).
- Nel ramo: commit piccoli e frequenti, uno per ogni passo funzionante, con messaggi in italiano (es. `Aggiunge favicon generate dal logo`).
- Dopo ogni commit nel ramo, subito `git push` come copia di sicurezza.
- Punti aperti, idee rimandate e difetti residui si registrano come issue su GitHub (`gh issue create`), non solo in chat.
- Il merge squash unisce tutti i commit del ramo in **un solo commit per fase** su `main`, con titolo `Fase N: descrizione breve`.
- Flusso:
  1. `git switch -c fase-N-nome`
  2. per ogni passo funzionante: `git add <file>` → `git commit -m "..."`
  3. `git push -u origin fase-N-nome`
  4. `gh pr create --base main --title "Fase N: ..." --body "..."`
  5. `gh pr merge --squash --delete-branch`
  6. `git switch main` → `git pull`
- Mai `git push --force`, mai riscrivere la storia di `main`.
  - **Unica eccezione, già avvenuta (4 dicembre 2026), approvata da Saverio:** il commit della Fase 1 (`5d459d9`) era firmato con l'email personale, perché il merge squash lo crea GitHub con l'email principale dell'account. L'autore è stato corretto con `git commit --amend --author=…` (nuovo hash `cc9fb23`) e pubblicato con `git push --force-with-lease=main:5d459d9 origin main`. Non è un precedente: ogni nuova riscrittura richiede di nuovo un'approvazione esplicita.
- Email dei commit: quella noreply di GitHub, impostata solo per questo repo.
- **I merge fatti con gh su GitHub usano l'email dell'account: tenere sempre attiva l'opzione "Keep my email addresses private"** (Settings → Emails), insieme a "Block command line pushes that expose my email".
- **Prima di ogni merge verificare con `git log --format='%h %ae'` che compaiano solo email noreply.**

## Privacy
- La galleria mostra **solo screenshot e descrizione** dei progetti.
- Le card sono scritte in `index.html`. Una card entra solo quando c'è il suo screenshot: niente card vuote o finte.
- **Nessun link** ad app che contengono dati personali o di famiglia.
- Gli screenshot non devono mostrare nomi, email, numeri di telefono, indirizzi, foto di persone o dati reali: usare dati finti o oscurarli.
- Nel repo **mai** chiavi API, token, file `.env` o dati personali. Il sito è statico e non ne ha bisogno.
- Prima di ogni commit controllare con `git status` e `git diff --staged` cosa si sta per pubblicare.

## Aggiungere un progetto
Il sito è l'archivio dei progetti personali di Saverio. Ogni progetto ha una cartella
`projects/<slug>/` con `project.json` (testi in inglese, screenshot con alt, link facoltativo);
pagina di dettaglio, card in `index.html` e anteprima `og.png` li genera `tools/build_projects.py`.
Le pagine generate non si modificano a mano: si cambiano i dati o il modello e si rilancia lo script.

Regole:
- Un progetto entra nel sito **solo quando Saverio lancia `/nuovo-progetto`**
  (comando in `.claude/commands/nuovo-progetto.md`). Claude non propone, non prepara e non
  aggiunge progetti di sua iniziativa, nemmeno quando finisce un lavoro in un altro repo.
- Entra solo un progetto **senza dati personali o aziendali**: nei testi, negli screenshot e nei link.
- **Nessun link ad app con dati personali.** Il link esterno si mette solo se il progetto è pubblico.
- Saverio controlla ogni screenshot per la privacy prima del commit; Claude non lo dà per buono da solo.
- I testi li scrive Saverio in italiano; Claude li traduce in inglese e li salva solo dopo l'approvazione.
- Ramo `progetto-<slug>`, PR con titolo `Progetto: <titolo>`, merge squash come per le fasi.
- Criteri prima della PR: script rilanciato senza modifiche (`git status` pulito), Console e Rete
  senza errori, navigazione da tastiera, pagina completa senza JavaScript, Lighthouse mobile ≥ 95
  nelle quattro categorie (misura definitiva sul sito online dopo il merge).

## Accessibilità
- Ogni immagine ha un `alt` descrittivo in inglese. Le immagini solo decorative hanno `alt=""`.
- Il canvas è decorativo (`aria-hidden="true"`). Il contenuto equivalente (nome, logo, titolo `<h1>`) è nell'HTML.
- Navigazione da tastiera:
  - link "Skip to projects" come primo elemento focalizzabile;
  - card raggiungibili con Tab, in ordine logico;
  - focus sempre visibile (`:focus-visible`), mai `outline: none` senza un'alternativa;
  - l'animazione non blocca lo scroll né il focus.
- Progressive enhancement: la galleria è HTML semantico (`<main>`, `<section>`, `<article>`, `<h2>`) leggibile anche se il canvas non si carica, se JavaScript fallisce o se Canvas non è supportato. Le animazioni si aggiungono sopra, non sono indispensabili.
- Contrasto del testo almeno WCAG AA (4.5:1), anche con il colore d'accento.
- `prefers-reduced-motion` rispettato ovunque, galleria compresa.

## Cose da NON fare
- Non aggiungere framework, librerie, npm, bundler o file `package.json`.
- Non caricare script o font da CDN esterni.
- Non rendere il sito dipendente dagli script in `tools/`.
- Non passare a WebGL senza una misura che lo giustifichi.
- Non creare file monolitici che mescolano più responsabilità.
- Non scrivere testi del sito in italiano né commenti in inglese.
- Non modificare `assets/logo.svg`.
- Non scegliere il colore d'accento al posto di Saverio.
- Non inserire link ad app con dati personali o di famiglia.
- Non committare direttamente su `main` e non fare force-push.
- Non salvare bozze (es. modifiche a CLAUDE.md) senza approvazione esplicita.
- Se trovi modifiche che non hai fatto tu, fermati e chiedi prima di sovrascriverle o ripristinarle.
- Non passare alla fase successiva senza il "avanti" di Saverio.
- Non proporre, preparare o aggiungere progetti al sito senza che Saverio abbia lanciato `/nuovo-progetto`.
- Non modificare a mano le pagine in `projects/*/index.html`: sono generate.
- Non chiudere issue, non fare merge e non cancellare rami senza un ok esplicito di Saverio nella sessione corrente, anche in auto mode.
