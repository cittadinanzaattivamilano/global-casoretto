# Global Casoretto

Come potrebbe cambiare il Casoretto (Municipio 3, Milano): otto idee tra piazze senza auto, strade più sicure e più alberi.

**Sito:** https://www.camimilano.it/global-casoretto/

- **Una sola mappa del quartiere**, con tutti i progetti disegnati al loro posto. Più ci si avvicina, più dettagli compaiono.
- **Oggi / Domani**: un interruttore mostra lo stato attuale e il progetto.
- **Mappa libera**: ci si muove e si ingrandisce liberamente; un clic su una zona apre la scheda e sposta la mappa solo se serve.
- **Giro guidato**: il pulsante "Prossimo" porta da un luogo al successivo.
- **Per approfondire**: una pagina tecnica per ogni tavola e tutte le tavole scaricabili in PDF e PNG (`tavole/`).

| N. | Luogo |
|---|---|
| 1 | Piazza Durante (con l'affaccio) |
| 2 | La passeggiata di via Casoretto |
| 3 | Piazza San Materno (con via Accademia) |
| 4 | Cinema del Casoretto |
| 5 | Viale Lombardia |
| 6 | Via Teodosio |
| 7 | Via Porpora |
| 8 | Largo Gemito |

Idee di concept: misure e numeri sono indicativi.

## Com'è fatto

Sito statico, senza build: HTML, CSS e JavaScript, con [Leaflet](https://leafletjs.com/) (BSD-2-Clause) per la mappa. La mappa è fatta di tasselli già disegnati in `tiles/oggi` e `tiles/domani`; i testi e i punti sono in `assets/data.js`. Pubblicato con GitHub Pages dal ramo `main`.

## Fonti

"Oggi" è lo stato attuale secondo il Database Topografico 2020 del Comune di Milano (CC BY 4.0) e il censimento degli alberi (open data, marzo 2025). Fermate e linee: ATM, open data del Comune di Milano. Ferrovia: © OpenStreetMap contributors. Via Porpora riprende la proposta «Via Porpora si Cura» di Città delle Persone e del comitato Verde Porpora. Piazza San Materno riprende il progetto di urbanistica tattica di Auge architetti, Città delle Persone e Maledette Biciclette Milanesi, concordato con AMAT nel marzo 2024 (planimetria e render in `materiali/` e `img/san-materno/`) e l'idea di un unico ambito intorno alla chiesa dal libro «Milano spazio pubblico. Un atlante in divenire dello spazio di tutti» (Quinzii Terna Architecture, LetteraVentidue Edizioni); il render di via Accademia è di Quinzii Terna Architecture (Chiara Quinzii e Diego Terna).

`sorgenti/san-materno-ambito.svg` è il disegno vettoriale di piazza San Materno nelle coordinate della mappa (1 unità ≈ 0,47 m), da cui sono stati ridisegnati i tasselli della zona.
