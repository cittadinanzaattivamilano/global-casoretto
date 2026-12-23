# Global Casoretto

Un piano per il Casoretto (Milano, Municipi 2 e 3): nove interventi pensati insieme. Tre piazze, cinque strade più lente con le ciclabili, un cinema da riaprire e circa 400 alberi nuovi.

**Sito:** https://www.camimilano.it/global-casoretto/

- **Home**: la mappa del quartiere con i nove interventi, divisi in piazze, strade e cinema; il confronto tra oggi e progetto, il progetto in breve, le tavole da scaricare, chi siamo e le fonti.
- **Una pagina per intervento**, sempre nello stesso ordine: titolo, mappa, cosa cambia, sezione (per le strade), nel dettaglio, alberi, immagini, tavola.
- **Una sola mappa, sempre la stessa**: zoom e spostamento liberi, Oggi/Progetto negli interventi, legenda. Sul telefono si muove con un dito e si ingrandisce con due.
- **Segni**: gli interventi si riconoscono dal nome, i numeri indicano i punti dentro un intervento.

Ogni intervento dice a che punto è: proposta, progetto di studio, o in parte concordato con AMAT.

## Com'è fatto

Sito statico. Le pagine sono generate da `assets/data.js` (testi e punti); stile in `assets/gc4.css`, script in `assets/gc4.js`. La mappa usa [MapLibre GL JS](https://maplibre.org/) (BSD-3-Clause, in `assets/vendor/`) sui tasselli già disegnati in `tiles/oggi` e `tiles/domani`. Le strade sono disegnate in scala a partire dal rilievo: corsie da 3,25 m, ciclabili da 1,5 m, aiuole, fermate e piazzole seguono la stessa regola ovunque. Le auto in sosta sono indicative. Pubblicato con GitHub Pages dal ramo `main`.

## Fonti

"Oggi" è lo stato attuale secondo il Database Topografico 2020 del Comune di Milano (CC BY 4.0) e il censimento degli alberi (open data, marzo 2025). Fermate e linee: ATM, open data del Comune di Milano. Strisce pedonali, binari e ferrovia: © OpenStreetMap contributors (ODbL). Via Predabissi è un progetto di Primitivo Studio e Urbanfile (2026). Via Porpora riprende la proposta «Via Porpora si Cura» di Città delle Persone e del comitato Verde Porpora. Piazza San Materno riprende il progetto di urbanistica tattica di Auge architetti, concordato con AMAT nel marzo 2024 (planimetria e render in `materiali/` e `img/san-materno/`) e l'idea di un unico ambito intorno alla chiesa dal libro «Milano spazio pubblico. Un atlante in divenire dello spazio di tutti» (Quinzii Terna Architecture, LetteraVentidue Edizioni); il render di via Accademia è di Quinzii Terna Architecture (Chiara Quinzii e Diego Terna).

`sorgenti/san-materno-ambito.svg` è il disegno vettoriale di piazza San Materno nelle coordinate della mappa (1 unità ≈ 0,47 m), da cui sono stati ridisegnati i tasselli della zona.
