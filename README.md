# Global Casoretto

Un piano per il Casoretto (Municipio 3, Milano): otto interventi pensati insieme. Tre piazze, quattro strade più lente con le ciclabili, un cinema da riaprire e circa 400 alberi nuovi.

**Sito:** https://www.camimilano.it/global-casoretto/

- **Home**: la mappa del quartiere con gli otto interventi, divisi in piazze, strade e cinema; il progetto in breve, le tavole da scaricare, chi siamo e le fonti.
- **Una pagina per intervento**, sempre nello stesso ordine: titolo, mappa, cosa cambia, sezione (per le strade), nel dettaglio, alberi, immagini, tavola.
- **Una sola mappa, sempre la stessa**: zoom e spostamento liberi, Oggi/Progetto negli interventi, legenda, schermo intero. Sul telefono si muove con due dita.
- **Segni**: gli interventi si riconoscono dal nome, i numeri indicano i punti dentro un intervento.
- `mappa/`: la vecchia mappa esplorabile, tenuta come archivio.

Proposta di concept: misure e numeri sono indicativi.

## Com'è fatto

Sito statico. Le pagine sono generate da `assets/data.js` (testi e punti); stile in `assets/gc4.css`, script in `assets/gc4.js`. La mappa usa [MapLibre GL JS](https://maplibre.org/) (BSD-3-Clause, in `assets/vendor/`) sui tasselli già disegnati in `tiles/oggi` e `tiles/domani`. Pubblicato con GitHub Pages dal ramo `main`.

## Fonti

"Oggi" è lo stato attuale secondo il Database Topografico 2020 del Comune di Milano (CC BY 4.0) e il censimento degli alberi (open data, marzo 2025). Fermate e linee: ATM, open data del Comune di Milano. Ferrovia: © OpenStreetMap contributors. Via Porpora riprende la proposta «Via Porpora si Cura» di Città delle Persone e del comitato Verde Porpora. Piazza San Materno riprende il progetto di urbanistica tattica di Auge architetti, concordato con AMAT nel marzo 2024 (planimetria e render in `materiali/` e `img/san-materno/`) e l'idea di un unico ambito intorno alla chiesa dal libro «Milano spazio pubblico. Un atlante in divenire dello spazio di tutti» (Quinzii Terna Architecture, LetteraVentidue Edizioni); il render di via Accademia è di Quinzii Terna Architecture (Chiara Quinzii e Diego Terna).

`sorgenti/san-materno-ambito.svg` è il disegno vettoriale di piazza San Materno nelle coordinate della mappa (1 unità ≈ 0,47 m), da cui sono stati ridisegnati i tasselli della zona.
