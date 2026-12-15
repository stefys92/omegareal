# La Villa di Sangue 4 · Il cimitero perduto — 209

Estrarre tutta la cartella 209. Il punto di avvio Windows rimane Avvia-OmegaReal.bat.
Sono disponibili gli stessi percorsi /pc/, /vr/ e /cel/ della build di partenza.
Per confrontare la luce precedente, aprire /pc/?lighting=classic oppure /vr/?lighting=classic sullo stesso server.
Il parametro disattiva il nuovo trattamento grafico. La gestione ottimizzata dell'elenco luci resta attiva.
Per tornare alla 209 basta eliminare il parametro. La cartella originale 208 rimane separata.

## Cosa cambia

- Due lightmap planari dei pavimenti, con la sagoma dei cinque infissi, la penombra e l'occlusione alla base delle pareti.
- Una griglia 3D di luce diffusa per villa, percorso dei lampioni, sotterranei, altare e cripta. La componente della cripta segue lo sblocco.
- Cielo HDR sintetico per i riflessi PBR sui dispositivi compatibili. Il vetro usa la direzione rifratta per campionare il campo luminoso. Non viene renderizzata una seconda vista della scena.
- Variazione della rugosità nelle zone basse, pulviscolo presso le finestre, oscillazione della lanterna e animazione del bordo dell'apparizione.
- Selezione delle luci mobili con riuso dei vettori e dei record di priorità.

## Profili

PC e PC VR ricevono la griglia completa (4,8 MB prima del caricamento sulla GPU).
In modalità VR su Android, Quest e OculusBrowser la griglia ridotta pesa 0,6 MB e la variazione di umidità è disattivata.
Le lightmap dei due piani usano insieme 1,84 MB. In modalità cel si usano solo la griglia ridotta e gli effetti leggeri, senza lightmap planari e pulviscolo.
La decompressione richiede DecompressionStream. In sua assenza si mantiene l'illuminazione di base.
Le impostazioni WebXR e la regolazione della risoluzione già presenti nella 208 rimangono disponibili.

## Manutenzione

Il file bake209.py genera devlan-field.mjs. Eseguirlo con Python e NumPy solo per modificare il bake.
La griglia copre x da -30 a 50, y da -4 a 8 e z da -40 a 40. Il calcolo usa volumi semplificati e diffusione tra celle vicine.
Se si spostano pareti, finestre o lampioni occorre aggiornare le coordinate nello script e rigenerare il file.
L'atlante dei pavimenti è proiettato in coordinate mondo. Non richiede nuove UV dei GLB.
Il modulo devlan-lighting.mjs integra gli shader con Three.js 0.170.0.
Non è un bake Cycles dell'intera geometria. Le ombre dei singoli mobili non sono incluse nel precalcolo.
Il progetto contiene sorgenti, non un nuovo EXE o APK.

## Stato

Verificati sintassi JavaScript, riferimenti locali del modulo principale e dimensioni dei dati decompressi.
Il gioco non è stato eseguito. Compilazione GLSL, resa stereoscopica, luminosità e prestazioni restano da verificare sui dispositivi.
