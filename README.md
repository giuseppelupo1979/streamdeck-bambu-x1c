# Plugin Stream Deck per Bambu Lab X1 Carbon

![Anteprima dei tasti](tools/preview/anteprima.png)

Plugin per Stream Deck (SDK Elgato v3, macOS) che legge lo stato della X1 Carbon tramite il canale MQTT locale della stampante (porta 8883, TLS, utente `bblp`, codice di accesso LAN). La stampante può restare collegata al cloud Bambu: il monitoraggio funziona comunque.

## Tasti

| Tasto | Cosa mostra | Pressione |
|---|---|---|
| Stato stampa | Anello di avanzamento, stato, percentuale, tempo residuo, ora di fine o strato | Cambia vista |
| Temperatura | Ugello, piatto o camera, con obiettivo e barra | Aggiorna i dati |
| Slot AMS | Colore reale, materiale, residuo, slot in uso (anche bobina esterna) | Aggiorna i dati |
| Avvisi | Numero di avvisi HMS ed errori, con codice del primo | Aggiorna i dati |
| Luce camera | Stato della luce | Accende o spegne |
| Pausa / Riprendi | Pausa durante la stampa, play quando è in pausa | Pausa o ripresa |
| Velocità | Profilo attuale (Silenziosa, Standard, Sport, Ludicrous) | Profilo successivo |
| Stop stampa | Pulsante rosso attivo solo durante una stampa | Annulla tenendo premuto 2 secondi |

I comandi (luce, pausa, velocità, stop) con il cloud attivo possono essere rifiutati dal firmware, che richiede l'autorizzazione di Bambu: in quel caso il tasto mostra "RIFIUTATO" o "NESSUNA RISPOSTA" e non succede nulla. Funzionano sempre in modalità LAN Only con Developer Mode.

A fine stampa arriva una notifica di macOS (disattivabile nel pannello impostazioni).

## Installazione

Scarica `it.giuseppelupo.bambux1c.streamDeckPlugin` dalla sezione Releases e aprilo con un doppio clic: lo installa l'app Stream Deck (versione 7.1 o successiva, macOS 12 o successivo).

## Configurazione

Nel pannello impostazioni di un qualsiasi tasto, sezione "Connessione alla stampante": indirizzo IP, numero di serie e codice di accesso LAN (dal display della stampante). Valgono per tutti i tasti. Sono salvati nelle impostazioni globali di Stream Deck sul Mac e non finiscono mai nel repository.

L'IP della stampante si può scoprire anche dal Mac ascoltando l'annuncio che la stampante invia sulla porta UDP 2021. Conviene riservarlo sul router (DHCP), perché se cambia il plugin non trova più la stampante.

Per un pulsante cartella che apre la pagina dei controlli c'è l'icona `icone/X1C-controlli.png`.

## Sviluppo

```
npm install
npm run build        # bundle in it.giuseppelupo.bambux1c.sdPlugin/bin
npm run pack         # valida e crea dist/it.giuseppelupo.bambux1c.streamDeckPlugin
python3 tools/icons.py   # rigenera le icone PNG
```

Anteprima dei tasti con dati simulati: `tools/preview/anteprima.png` (script `tools/preview.ts`).

Struttura: `src/printer.ts` (connessione MQTT e stato), `src/render.ts` (grafica SVG dei tasti), `src/actions/` (le azioni), `build.mjs` (bundle e Property Inspector).
