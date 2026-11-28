<p align="center">
  <img src="icone/X1C-controlli.png" width="128" alt="Icona X1C">
</p>

<h1 align="center">Bambu X1 Carbon per Stream Deck</h1>

<p align="center">
Un plugin per Elgato Stream Deck che porta sui tasti lo stato della stampante Bambu Lab X1 Carbon: avanzamento, tempi, temperature, filamenti AMS, avvisi e comandi rapidi.<br>
Comunica direttamente con la stampante in rete locale, senza passare dal cloud.
</p>

<p align="center">
  <img src="docs/img/layout.png" width="720" alt="Layout consigliato su Stream Deck a 15 tasti">
</p>

## Indice

- [Come funziona](#come-funziona)
- [Installazione](#installazione)
- [Configurazione](#configurazione)
- [I tasti, uno per uno](#i-tasti-uno-per-uno)
- [Le manopole (Stream Deck +)](#le-manopole-stream-deck-)
- [Stati di connessione e messaggi](#stati-di-connessione-e-messaggi)
- [Layout consigliato](#layout-consigliato)
- [Cloud, LAN Only e comandi](#cloud-lan-only-e-comandi)
- [Icone e immagini](#icone-e-immagini)
- [Sviluppo](#sviluppo)

## Come funziona

La X1 Carbon espone un canale MQTT locale cifrato (porta 8883, TLS, utente `bblp`, password uguale al codice di accesso LAN). Il plugin apre **una sola connessione** condivisa da tutti i tasti, chiede alla stampante lo stato completo e poi riceve gli aggiornamenti incrementali circa una volta al secondo. Ogni tasto viene ridisegnato solo quando il suo contenuto cambia davvero.

Le grafiche dei tasti sono disegnate in SVG dal plugin stesso: colori, testi e anelli di avanzamento rispecchiano i dati reali della stampante, compreso il colore esatto di ogni bobina nell'AMS.

## Installazione

1. Scarica `it.giuseppelupo.bambux1c.streamDeckPlugin` dalla pagina **Releases** del repository.
2. Aprilo con un doppio clic: lo installa l'app Stream Deck.
3. Nell'elenco azioni dell'app compare la categoria **Bambu X1 Carbon** con 8 azioni per i tasti e 4 per le manopole dello Stream Deck +.

Requisiti: app Stream Deck 7.1 o successiva, macOS 12 o successivo.

## Configurazione

Trascina un'azione qualsiasi su un tasto e apri il pannello impostazioni sotto. Nella sezione **Connessione alla stampante** inserisci:

| Campo | Dove trovarlo |
|---|---|
| Indirizzo IP | Display della stampante, Impostazioni, scheda Rete. In alternativa si scopre dal Mac ascoltando l'annuncio che la stampante invia sulla porta UDP 2021. |
| Numero di serie | Display della stampante (Impostazioni, Generale, Device Info) oppure Bambu Studio, scheda Device, sezione Update. Inizia con `00M`. |
| Codice di accesso | Display della stampante, Impostazioni, scheda Rete. 8 caratteri, cambia dopo un ripristino di fabbrica. |
| Notifiche | Se attivo, a fine stampa arriva una notifica di macOS con suono (Glass se riuscita, Basso se fallita). |

Questi dati valgono per **tutti i tasti**: basta inserirli una volta. La riga **Stato** del pannello diventa verde con la scritta "Connessa" quando il collegamento riesce. I dati restano nelle impostazioni di Stream Deck sul Mac e non finiscono mai nel repository.

> Consiglio: riserva l'indirizzo IP della stampante nelle impostazioni DHCP del router. Se l'IP cambia dopo una riaccensione, il plugin non trova più la stampante.

## I tasti, uno per uno

### 1. Stato stampa

Il tasto principale: un anello che si riempie con l'avanzamento, colorato in base allo stato, con il valore grande al centro.

| Percentuale | Tempo residuo | Ora di fine | Strato |
|:---:|:---:|:---:|:---:|
| <img src="docs/img/tasti/stato-percentuale.png" width="96" alt="Percentuale"> | <img src="docs/img/tasti/stato-residuo.png" width="96" alt="Tempo residuo"> | <img src="docs/img/tasti/stato-ora-fine.png" width="96" alt="Ora di fine"> | <img src="docs/img/tasti/stato-strato.png" width="96" alt="Strato"> |
| Avanzamento in % e tempo residuo sotto | Tempo che manca e ora di fine | Ora prevista di fine (anche "domani 08:15") | Strato attuale su strati totali |

**Pressione:** passa alla vista successiva (percentuale, residuo, ora di fine, strato) e la ricorda. La vista iniziale si sceglie anche dal pannello impostazioni.

Fuori dalla stampa il tasto cambia aspetto:

| In pausa | Pronta | Finita | Fallita |
|:---:|:---:|:---:|:---:|
| <img src="docs/img/tasti/stato-pausa.png" width="96" alt="In pausa"> | <img src="docs/img/tasti/stato-pronta.png" width="96" alt="Pronta"> | <img src="docs/img/tasti/stato-finita.png" width="96" alt="Finita"> | <img src="docs/img/tasti/stato-fallita.png" width="96" alt="Fallita"> |
| Anello arancione | Stampante libera | Spunta blu e nome del lavoro | Croce rossa e nome del lavoro |

Colori dell'anello: verde in stampa, arancione in preparazione o in pausa, blu a stampa finita, rosso se fallita.

### 2. Temperatura

| Ugello | Piatto in riscaldamento | Camera | Spento |
|:---:|:---:|:---:|:---:|
| <img src="docs/img/tasti/temp-ugello.png" width="96" alt="Ugello"> | <img src="docs/img/tasti/temp-piatto-riscalda.png" width="96" alt="Piatto"> | <img src="docs/img/tasti/temp-camera.png" width="96" alt="Camera"> | <img src="docs/img/tasti/temp-spento.png" width="96" alt="Spento"> |
| Verde: temperatura raggiunta | Arancione: sta scaldando | Blu: sensore della camera | Grigio: nessun obiettivo |

Mostra la temperatura attuale, una barra proporzionale (fino a 300° per l'ugello, 110° per il piatto, 60° per la camera) e la temperatura obiettivo. Il sensore si sceglie nel pannello impostazioni: **Ugello**, **Piatto** o **Camera**. Per avere tutte e tre basta usare tre tasti.

**Pressione:** chiede alla stampante un aggiornamento completo dei dati.

### 3. Slot AMS

| Slot pieno | Slot in uso | Slot vuoto | Bobina scura | Bobina esterna |
|:---:|:---:|:---:|:---:|:---:|
| <img src="docs/img/tasti/ams-slot1.png" width="96" alt="Slot"> | <img src="docs/img/tasti/ams-slot2-in-uso.png" width="96" alt="In uso"> | <img src="docs/img/tasti/ams-slot3-vuoto.png" width="96" alt="Vuoto"> | <img src="docs/img/tasti/ams-slot4.png" width="96" alt="Scura"> | <img src="docs/img/tasti/ams-esterna.png" width="96" alt="Esterna"> |

Il riquadro prende **il colore reale del filamento** caricato, con il tipo di materiale e la percentuale residua (se l'AMS la conosce). Il testo diventa nero o bianco in automatico per restare leggibile. Lo slot che sta stampando ha il bordo bianco e la scritta **IN USO**. Sotto compare il nome commerciale del filamento.

Nel pannello impostazioni si sceglie **Unità AMS** (da 1 a 4, oppure **Bobina esterna**) e **Slot** (da 1 a 4). Con un AMS servono quattro tasti, uno per slot.

**Pressione:** aggiorna i dati.

### 4. Avvisi

| Tutto a posto | Avvisi attivi |
|:---:|:---:|
| <img src="docs/img/tasti/avvisi-ok.png" width="96" alt="Nessun avviso"> | <img src="docs/img/tasti/avvisi-allarme.png" width="96" alt="Avvisi"> |

Conta gli avvisi HMS della stampante (Health Management System) più un eventuale errore di stampa. Con avvisi attivi il tasto diventa rosso e mostra il codice del primo, nel formato usato dalla documentazione Bambu (`0700_8000_0002_0001`), da cercare sul wiki Bambu Lab.

**Pressione:** aggiorna i dati.

### 5. Luce camera

| Accesa | Spenta |
|:---:|:---:|
| <img src="docs/img/tasti/luce-on.png" width="96" alt="Luce accesa"> | <img src="docs/img/tasti/luce-off.png" width="96" alt="Luce spenta"> |

Mostra lo stato della luce interna della camera. **Pressione:** la accende o la spegne.

### 6. Pausa / Riprendi

| Durante la stampa | In pausa | Nessuna stampa |
|:---:|:---:|:---:|
| <img src="docs/img/tasti/pausa.png" width="96" alt="Pausa"> | <img src="docs/img/tasti/riprendi.png" width="96" alt="Riprendi"> | <img src="docs/img/tasti/pausa-disattivo.png" width="96" alt="Disattivo"> |

Il tasto cambia funzione da solo. **Pressione:** mette in pausa la stampa in corso oppure la riprende. Senza una stampa attiva è grigio e non fa nulla.

### 7. Velocità

| Silenziosa | Standard | Sport | Ludicrous |
|:---:|:---:|:---:|:---:|
| <img src="docs/img/tasti/velocita-silenziosa.png" width="96" alt="Silenziosa"> | <img src="docs/img/tasti/velocita-standard.png" width="96" alt="Standard"> | <img src="docs/img/tasti/velocita-sport.png" width="96" alt="Sport"> | <img src="docs/img/tasti/velocita-ludicrous.png" width="96" alt="Ludicrous"> |

Mostra il profilo di velocità attivo con barre colorate. **Pressione:** passa al profilo successivo (dopo Ludicrous torna a Silenziosa). Funziona solo durante una stampa.

### 8. Stop stampa

| Attivo | Disattivo |
|:---:|:---:|
| <img src="docs/img/tasti/stop.png" width="96" alt="Stop"> | <img src="docs/img/tasti/stop-disattivo.png" width="96" alt="Disattivo"> |

Annulla la stampa in corso. Per evitare incidenti serve **tenere premuto il tasto per 2 secondi**: mentre lo tieni compare "TIENI PREMUTO", e se lo rilasci prima compare "ANNULLATO" e la stampa prosegue. Senza una stampa attiva il tasto è spento.

## Le manopole (Stream Deck +)

Sullo Stream Deck + ci sono 4 azioni pensate per le manopole. Ognuna usa l'intero display sopra la manopola (200×100 px) e funziona in tre modi: **girando**, **premendo** la manopola e **toccando** il display.

Le manopole che cambiano un'impostazione della stampante non agiscono subito. Girando scegli il valore, che compare con una **barra arancione "PREMI PER APPLICARE"**. Il valore viene inviato solo quando premi la manopola o tocchi il display. Se non confermi entro 6 secondi, la scelta si annulla da sola. In questo modo una rotazione involontaria non cambia nulla.

<p align="center">
  <img src="docs/img/layout-plus.png" width="640" alt="Layout consigliato su Stream Deck +">
</p>

### 9. Stato (manopola)

| Avanzamento | Temperature | AMS | Lavoro |
|:---:|:---:|:---:|:---:|
| <img src="docs/img/manopole/stato-avanzamento.png" width="200" alt="Avanzamento"> | <img src="docs/img/manopole/stato-temperature.png" width="200" alt="Temperature"> | <img src="docs/img/manopole/stato-ams.png" width="200" alt="AMS"> | <img src="docs/img/manopole/stato-lavoro.png" width="200" alt="Lavoro"> |

Un cruscotto completo in un solo display, con quattro viste: avanzamento (percentuale, tempo residuo, ora di fine e barra), le tre temperature con i rispettivi obiettivi, i quattro slot AMS con il colore reale e il residuo, il nome del lavoro con lo strato attuale. I puntini in basso indicano la vista attiva.

| Gesto | Effetto |
|---|---|
| Girare | Vista precedente o successiva |
| Toccare il display | Vista successiva |
| Premere | Aggiorna tutti i dati dalla stampante |

Solo lettura: funziona anche con la stampante collegata al cloud.

### 10. Velocità (manopola)

| Profilo attuale | Nuovo profilo da confermare |
|:---:|:---:|
| <img src="docs/img/manopole/velocita.png" width="200" alt="Velocità"> | <img src="docs/img/manopole/velocita-scelta.png" width="200" alt="Scelta"> |

| Gesto | Effetto |
|---|---|
| Girare | Sceglie il profilo: Silenziosa, Standard, Sport, Ludicrous (in alto a destra resta indicato quello attuale) |
| Premere o toccare | Applica il profilo scelto |

Funziona solo durante una stampa. Senza una stampa attiva compare "NESSUNA STAMPA".

### 11. Temperatura (manopola)

| Ugello | Nuovo obiettivo del piatto da confermare |
|:---:|:---:|
| <img src="docs/img/manopole/temperatura-ugello.png" width="200" alt="Ugello"> | <img src="docs/img/manopole/temperatura-piatto-scelta.png" width="200" alt="Piatto"> |

Regola la temperatura obiettivo dell'**ugello** (fino a 300°) o del **piatto** (fino a 110°): l'elemento si sceglie nel pannello impostazioni. Il display mostra la temperatura attuale, la barra di riscaldamento e l'obiettivo.

| Gesto | Effetto |
|---|---|
| Girare | Obiettivo ±5° |
| Girare tenendo premuta la manopola | Regolazione fine ±1° |
| Premere e rilasciare (senza girare) o toccare | Applica l'obiettivo |
| Portare l'obiettivo a 0 | Spegne il riscaldamento |

Utile per preriscaldare il piatto prima di una stampa o per ritoccare l'ugello durante un test. Il comando inviato è G-code standard (`M104` per l'ugello, `M140` per il piatto).

### 12. Ventole (manopola)

| Ventola del pezzo | Nuova velocità da confermare |
|:---:|:---:|
| <img src="docs/img/manopole/ventola-pezzo.png" width="200" alt="Ventola pezzo"> | <img src="docs/img/manopole/ventola-camera-scelta.png" width="200" alt="Ventola camera"> |

Controlla una delle tre ventole della X1C, da scegliere nel pannello impostazioni: **raffreddamento pezzo**, **ausiliaria** (quella laterale grande) oppure **camera** (estrazione posteriore).

| Gesto | Effetto |
|---|---|
| Girare | Velocità ±10% |
| Premere o toccare | Applica la velocità |

Durante una stampa il G-code del lavoro può reimpostare le ventole al cambio di strato: la manopola mostra sempre la velocità reale riportata dalla stampante.

### Messaggi sulle manopole

Dopo la conferma il display mostra per un attimo **APPLICATO** in verde, oppure **RIFIUTATO**, **NESSUNA RISPOSTA** o **OFFLINE** in rosso insieme al segnale di avviso di Stream Deck. Velocità, temperatura e ventole sono comandi: valgono le stesse regole su cloud e LAN Only descritte più sotto.

## Stati di connessione e messaggi

Tutti i tasti mostrano lo stato del collegamento finché non arrivano i dati dalla stampante:

| Da configurare | In connessione | Offline | Comando rifiutato |
|:---:|:---:|:---:|:---:|
| <img src="docs/img/tasti/conn-configura.png" width="96" alt="Configura"> | <img src="docs/img/tasti/conn-connessione.png" width="96" alt="Connessione"> | <img src="docs/img/tasti/conn-offline.png" width="96" alt="Offline"> | <img src="docs/img/tasti/note-rifiutato.png" width="96" alt="Rifiutato"> |
| Mancano IP, serie o codice | Collegamento in corso | Stampante spenta o non raggiungibile: nuovo tentativo ogni 5 secondi | La stampante non ha accettato il comando |

Quando un comando riesce, Stream Deck mostra per un attimo la spunta verde sul tasto. Quando fallisce compare il triangolo, seguito per 3 secondi dal motivo: **RIFIUTATO**, **NESSUNA RISPOSTA** oppure **OFFLINE**.

## Layout consigliato

Il modo più comodo è raccogliere tutti i tasti in una **cartella** di Stream Deck, con l'icona `icone/X1C-controlli.png` sul tasto che la apre:

1. Trascina l'azione **Crea cartella** (categoria Stream Deck) su un tasto della pagina principale.
2. Trascina `icone/X1C-controlli.png` sull'immagine del tasto nel pannello impostazioni.
3. Fai doppio clic sulla cartella e disponi i tasti come nell'immagine in cima a questa pagina.

| Riga | Tasti |
|---|---|
| 1 | Indietro (creato dalla cartella), Stato stampa in percentuale, Stato stampa con ora di fine, Avvisi, Luce camera |
| 2 | Temperatura ugello, piatto e camera, Velocità, Pausa / Riprendi |
| 3 | AMS slot 1, 2, 3 e 4, Stop stampa (in basso a destra, lontano dagli altri comandi) |

Sullo **Stream Deck +** (immagine nella sezione delle manopole) gli 8 tasti ospitano Stato stampa, Avvisi, Luce, Pausa, tre slot AMS e Stop, mentre le quattro manopole sono Stato, Velocità, Temperatura ugello e Ventola del pezzo.

## Cloud, LAN Only e comandi

Con i firmware attuali la X1 Carbon richiede un'autorizzazione Bambu per i comandi inviati da software di terze parti, a meno che non sia in modalità **LAN Only** con **Developer Mode** attiva (che però scollega la stampante dal cloud e da Bambu Handy).

| Funzione | Stampante collegata al cloud | LAN Only + Developer Mode |
|---|---|---|
| Lettura di stato, temperature, AMS e avvisi | Sì | Sì |
| Notifica di fine stampa | Sì | Sì |
| Luce, pausa, velocità, stop, temperature, ventole | Possono essere rifiutati | Sì |

Il plugin non cambia nessuna impostazione della stampante: se un comando viene rifiutato, il tasto lo segnala e la stampa non subisce modifiche.

## Icone e immagini

### Icone del plugin

<p align="center"><img src="docs/img/icone-plugin.png" width="560" alt="Icone del plugin"></p>

| Icona | Dove compare | File |
|---|---|---|
| Stampante X1C | Icona del plugin nell'app Stream Deck e nel pacchetto di installazione | `it.giuseppelupo.bambux1c.sdPlugin/imgs/plugin/marketplace.png` |
| Stampante stilizzata | Accanto alla categoria **Bambu X1 Carbon** nell'elenco azioni | `it.giuseppelupo.bambux1c.sdPlugin/imgs/plugin/category-icon.png` |
| Cartella X1C | Da usare sul tasto cartella che apre la pagina dei controlli | `icone/X1C-controlli.png` (sorgente modificabile in `icone/X1C-controlli.svg`) |

### Icone delle azioni

<p align="center"><img src="docs/img/icone-azioni.png" width="720" alt="Icone delle azioni"></p>

Ogni azione ha due icone: quella piccola e monocromatica che compare nell'**elenco azioni** dell'app, e l'immagine **predefinita del tasto** (o della manopola), visibile solo per un istante prima che arrivino i dati della stampante. Da quel momento il plugin disegna il tasto in tempo reale, come nelle immagini delle sezioni precedenti.

### Tutte le immagini

| Cartella | Contenuto |
|---|---|
| `docs/img/tasti/` | Ogni tasto in tutti i suoi stati, in PNG e SVG |
| `docs/img/manopole/` | I display delle manopole dello Stream Deck +, in PNG e SVG |
| `docs/img/layout.png`, `docs/img/layout-plus.png` | Layout consigliati per Stream Deck a 15 tasti e Stream Deck + |
| `docs/img/icone-*.png` | Le gallerie di icone di questa sezione |
| `icone/` | Icona per il tasto cartella |

Tutte le immagini dei tasti mostrano una stampa **simulata**: sono generate dal codice del plugin stesso, quindi corrispondono esattamente a ciò che appare sullo Stream Deck.

## Sviluppo

```bash
npm install
npm run build            # bundle in it.giuseppelupo.bambux1c.sdPlugin/bin
npm run pack             # valida e crea dist/it.giuseppelupo.bambux1c.streamDeckPlugin
python3 tools/icons.py   # rigenera le icone dell'elenco azioni e dei tasti predefiniti
```

Rigenerare le immagini di questa documentazione:

```bash
npx esbuild tools/docs.ts --bundle --platform=node --format=esm --supported:decorators=false --outfile=/tmp/docs.mjs \
  --banner:js="import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);"
node /tmp/docs.mjs                    # SVG di ogni tasto in docs/img/tasti
# converti gli SVG in PNG (es. con ImageMagick), poi:
python3 tools/layout.py               # docs/img/layout.png
python3 tools/layout_plus.py          # docs/img/layout-plus.png
python3 tools/gallery.py              # docs/img/icone-azioni.png e icone-plugin.png
```

Struttura del codice:

| File | Contenuto |
|---|---|
| `src/printer.ts` | Connessione MQTT, fusione degli aggiornamenti, comandi e rilevamento di fine stampa |
| `src/render.ts` | Grafica SVG dei tasti (anelli, barre, testi adattivi, colori) |
| `src/actions/base.ts` | Base comune: tasti visibili, ridisegno solo se cambia, messaggi temporanei |
| `src/actions/index.ts` | Le 8 azioni per i tasti |
| `src/actions/dials.ts` | Le 4 azioni per le manopole dello Stream Deck + |
| `src/plugin.ts` | Avvio, impostazioni globali, stato nel pannello, notifiche macOS |
| `build.mjs` | Bundle con esbuild e generazione dei pannelli impostazioni |

Sviluppato da Giuseppe Lupo con Claude (Anthropic).
