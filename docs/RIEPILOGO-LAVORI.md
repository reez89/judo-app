# Riepilogo dei lavori sulla Judo App

Ultimo aggiornamento: 12 dicembre 2026.

Questo file riassume cosa è stato fatto sull'app, dove si trova nel codice e cosa resta in sospeso, così da riprendere il lavoro senza rileggere tutto.

---

## 1. Stato attuale

| Cosa | Stato |
|---|---|
| Branch `main` | Contiene PR #1–#4 (correzioni, redesign, "indietro", Android, Oggi) |
| Branch `feat/diario` | Pushato, commit `73c1989`. **PR verso `main` da creare/unire** |
| APK di debug | `android/app/build/outputs/apk/debug/app-debug.apk`, 110.8 MB, compilato da `feat/diario` |
| Test | 199 test passano, lint pulito, build senza avvisi |
| Provato su telefono | **No.** Health Connect va verificato con l'APK (vedi §6) |

Il design di tutte le schermate è sul canvas "Judo App — proposte di redesign": https://claude.ai/artifact/UqnQVGgYEVxTZbiyhKWVPo

---

## 2. Storia, in ordine

| # | Branch / PR | Cosa |
|---|---|---|
| 1 | `feat/redesign` → PR #1 | Correzioni di caricamento e salvataggio (`1abba5e`), poi redesign stile iOS (`14d62e0`) |
| 2 | `fix/indietro-scheda-tecnica` → PR #2 | "Indietro" dalla scheda tecnica torna alla sezione da cui si è partiti |
| 3 | `feat/android` → PR #3 | Piattaforma Android con Capacitor 8 |
| 4 | — (nessun commit) | Video Kodokan scaricati e ricompressi a 360p, inclusi nell'APK |
| 5 | `feat/oggi` → PR #4 | Primo avvio (benvenuto + scelta cintura) e nuova home "Oggi" |
| 6 | `feat/diario` → PR da aprire | Diario allenamenti, Health Connect, nuova aggiunta allenamento, scelta del tema, tema scuro "Notte indaco" |

---

## 3. Cosa fa l'app adesso

### Barra delle sezioni (in basso, pillola fluttuante)
**Oggi · Tecniche · Kata · Diario · Cinture.** La sezione attiva si allarga e mostra il nome. Nelle schede di dettaglio la barra scende fuori dallo schermo.
I Preferiti non hanno più una tab: si aprono dalla scorciatoia in Oggi (`/tabs/preferiti`).

### Primo avvio (`features/benvenuto/`)
- Benvenuto con i numeri dell'app (calcolati dai dati), poi "Che cintura hai?" con "Salta".
- Si vede una volta sola (`primo-avvio.service.ts`). Chi aveva già una cintura salvata non lo vede.

### Oggi (`features/oggi/`)
- **Tecnica del giorno** (`core/services/tecnica-del-giorno.ts`): stessa per tutto il giorno, scelta tra le tecniche della prossima cintura non ancora studiate.
- **Progresso** verso la prossima cintura con "Continua".
- **Ultimo allenamento** con "+" per registrarne uno.
- **Ripasso** (tecnica studiata a caso) e **Preferiti**.
- **Pulsante tema** in alto a destra: Automatico / Chiaro / Scuro.

### Tecniche e scheda tecnica (`features/tecniche/`)
- Lista divisa per cintura con conteggio "N di M" studiate, filtro Tutte / Nage-waza / Katame-waza.
- Scheda: video Kodokan (o immagine), passaggi colorati, cuore preferiti, "Segna come studiata", riga "Provata in N allenamenti · ultima volta il …" che apre il diario filtrato.
- La scheda è registrata anche sotto Oggi, Cinture e Preferiti (`tabs/tabs.routes.ts`), così "indietro" torna alla sezione giusta.
  **Attenzione:** i percorsi fissi (es. `oggi/allenamento`) devono stare **prima** di `oggi/:id`; c'è un test che lo controlla.

### Cinture (`features/cinture/`)
Card del progresso con "Continua" e percorso dei 6 gradi (Conquistata / Attuale / % / Da fare).

### Diario (`features/diario/`)
- Lista per mese con riepilogo (allenamenti, ore, tecniche più provate).
- **Aggiunta/modifica allenamento** (`allenamento.page.ts`, logica pura in `allenamento-form.ts`):
  - "Quando": Oggi / Ieri / Altro giorno, ora, durata con −/+ a passi di 15 min, "Come l'ultima volta".
  - "Cosa hai fatto": Allenamento / Randori / Kata / Gara.
  - Dettagli facoltativi che si aprono sulla pagina: tecniche (scelte, del programma della prossima cintura, recenti, ricerca), intensità 1–5 a parole (Facile → Al limite), nota con spunti.
  - Pulsante "Registra · Randori 1 h 30" (nuovo) o "Salva · …" (modifica).
- I dati vivono nell'app (`core/services/diario.service.ts`), anche senza Health Connect.

### Health Connect (solo Android)
- Interfaccia generica in `core/services/salute.gateway.ts` (pensata per aggiungere Apple Salute in futuro), logica in `salute.service.ts`, finto per i test in `salute.fake.ts`.
- Plugin Kotlin scritto nel progetto: `android/app/src/main/java/com/nicolarizzi/judoapp/HealthConnectPlugin.kt`, registrato in `MainActivity.java`.
- Pagina privacy: `src/assets/privacy.html`, mostrata nell'app (`features/privacy/`) e da Android tramite `PrivacyActivity.kt`.
- Comportamento deciso:
  - permessi chiesti dalla card "Collega Health Connect" nel Diario, mai all'avvio;
  - allenamenti inseriti a mano inviati come "arti marziali" con titolo e nota; modifiche e cancellazioni riportate; se l'invio fallisce si riprova dopo;
  - all'apertura del Diario: proposte delle sessioni "arti marziali" e "altro allenamento" degli ultimi 30 giorni, mai aggiunte senza conferma; sovrapposte a un allenamento esistente → proposta di **unione**; "Ignora" non le ripropone;
  - frequenza cardiaca e calorie mostrate se il permesso c'è.
- Configurazione Android: `minSdk 26`, Kotlin 2.2.20, Health Connect 1.1.0, permessi e `queries` in `AndroidManifest.xml`.

### Tema (`core/services/theme.service.ts`)
- Preferenza salvata con chiave `tema`: `sistema` | `chiaro` | `scuro`.
- Mette la classe `ion-palette-dark` su `<html>`, aggiorna `color-scheme`, meta `theme-color` e barra di stato Android.
- Ionic usa `palettes/dark.class.css` (non più `dark.system.css`).
- **Tema scuro "Notte indaco"** (`src/theme/variables.scss`): sfondo `#0d0b1a`, superfici `#1a1630`, card pastello come gradienti di luce colorata, pulsanti/selezioni lilla `#b4a6ff`. Le cinture scure sono in `src/global.scss` sotto `.ion-palette-dark`.

---

## 4. Dove mettere le mani (convenzioni)

- **Colori:** solo variabili `--judo-*` di `variables.scss`, mai colori fissi nelle pagine. Variabili utili: `--judo-scelta` / `--judo-on-scelta` (elemento selezionato), `--judo-velo*` (veli sopra le card pastello).
- **In scuro `--judo-lavender`, `--judo-mint`, `--judo-peach`, `--judo-rose` e `--belt-bg` sono gradienti:** usarli solo come `background`, mai come `color` o `border-color`.
- **Limite stili per pagina:** avviso a 4 kB, errore a 6 kB (`angular.json`). Se si sfora, spostare regole in `global.scss` limitate al componente (es. `app-allenamento { ... }`, `app-oggi .grado ...`).
- **TypeScript:** la lib non ha `flatMap` né `Object.fromEntries`; usare `reduce` o cicli.
- **Test:** ogni pagina e servizio ha il suo `.spec.ts`; le funzioni pure (`allenamento-form.ts`, `diario-calcoli.ts`, `tecnica-del-giorno.ts`) sono testate a parte.

---

## 5. Comandi

```powershell
npm start
```
Anteprima su http://localhost:4200.

```powershell
$env:CHROME_BIN="C:\Program Files\Google\Chrome\Application\chrome.exe"; npm test -- --watch=false --browsers=ChromeHeadless
```

```powershell
npm run lint
```

```powershell
npm run build
```

**APK di debug** (servono JDK 21 e Android SDK, già installati; `ANDROID_HOME` = `C:\Users\Principale\Android\Sdk`):

```powershell
npm run build; npx cap sync android; cd android; .\gradlew.bat assembleDebug
```

Risultato: `android/app/build/outputs/apk/debug/app-debug.apk`.

**Video Kodokan:** sono in `src/assets/media/kodokan/` (58 file a 360p, esclusi da git). Gli originali a 480p sono in `.video-cache`.
Attenzione: `npm run videos:sync` ricopia gli originali e annulla la compressione. Dettagli in `docs/VIDEO-KODOKAN.md`.

---

## 6. Da fare

1. **Creare e unire la PR di `feat/diario`:** https://github.com/reez89/judo-app/compare/main...feat/diario?expand=1
2. **Provare l'APK sul telefono:**
   1. Diario → compare "Collega Health Connect".
   2. Collega e concedi i permessi → in fondo "Health Connect: collegato".
   3. Registra un allenamento → in Health Connect (o Fitbit) c'è una sessione "Judo · …" di arti marziali con la nota.
   4. Modificalo e poi eliminalo → cambia e sparisce anche lì.
   5. Con un orologio: la sessione registrata compare tra le proposte del Diario.
   6. Dalle impostazioni dei permessi di Health Connect, il link alla privacy apre la pagina dell'app.
   7. Pulsante tema in Oggi: Automatico / Chiaro / Scuro, anche dopo aver chiuso e riaperto l'app.
3. **Rileggere la pagina privacy** (`src/assets/privacy.html`) prima di qualsiasi pubblicazione.

### Idee rimandate
- Backup / esportazione del diario.
- Apple Salute su iPhone (serve un Mac; l'interfaccia `salute.gateway.ts` è già pronta).
- Build firmata per il Play Store (serve una chiave; i video andrebbero in pacchetti separati se si superano i 200 MB).
- Calendario nel Diario.
- Possibile breve lampo del tema del telefono all'avvio, prima che venga letta la scelta salvata.

---

## 7. Ambiente sul computer

Installati per questo progetto: Git 2.56 (identità `reez89`), Node 26 LTS, Microsoft OpenJDK 21, Android SDK (`C:\Users\Principale\Android\Sdk`), Python 3.13, yt-dlp, ffmpeg.
Le pull request si creano dalla pagina "compare" di GitHub nel browser.
