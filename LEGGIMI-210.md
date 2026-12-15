# La Villa di Sangue 4 · Il cimitero perduto · Versione 210

Estrarre l'intera cartella 210 e avviare Avvia-OmegaReal.bat su Windows. Rimangono disponibili i percorsi /pc/, /vr/ e /cel/.
L'archivio contiene il progetto sorgente. I file delle versioni precedenti sono separati. LEGGIMI-209.md documenta la revisione precedente.

## Cosa osservare

- Carrozza. Il vetro ora entra nel telaio dello sportello. Ho riallineato il battente, portato il perno all'esterno e aggiunto due cerniere, supporti per la maniglia, battute e soglie. La struttura funzionale viene assemblata da devlan-caretaker.mjs. Aprendo il solo GLB in Blender si vede il modello di base.
- Villa. Sono stati corretti gli appoggi di specchio, quadro, appendiabiti, tende, lampade e ante, le sovrapposizioni di schienali, fianchi e cassetti, lo spessore del tappeto e la separazione fra intonaco e facciata.
- Cimitero. L'incrocio dei vialetti è stato tagliato per evitare superfici sovrapposte. Le braccia delle croci non occupano più la stessa superficie della parte verticale.
- Materiali. UV riproiettate per triangolo con separazione degli assi. Le finiture aggiunte o riassegnate comprendono legno laccato, ottone, cuoio, carta, metallo e trama della seta. Molte texture sono condivise e vengono assegnate durante il caricamento.
- Prestazioni. Riutilizzo della mappa delle ombre lunari su PC con aggiornamento durante il risveglio, selezione delle luci votive senza riordinare tutta la lista, aggiornamento degli alberi in quattro gruppi. Le tenaglie usano 34.318 triangoli da lontano e 190.656 da vicino. La texture è condivisa e il modello dettagliato resta in memoria.

## Illuminazione

La griglia di diffusione della 209 rimane la base. Cycles ha calcolato due nuovi atlanti e l'occlusione dei modelli.
- Villa, 448 × 512 RGBA. Luce diretta e indiretta sui due pavimenti e attenuazione lungo i bordi. La ricostruzione statica usa muri e aperture semplificati, scale e alcuni arredi reali.
- Esterno, 384 × 448 a un canale per lampioni e luci votive, con 87 tombe semplificate. Il motore ricostruisce la tinta ambrata. Il cielo e la luce lunare sono separati.
- Occlusione precalcolata per vertice su camera, cucina, scrittoio, sanitari, vasca, carrozza e pozzo. Gli elementi mobili mantengono le animazioni, mentre la loro occlusione locale corrisponde alla posa di riposo.
- La lanterna resta dinamica. La cripta, i cunicoli e le pareti continuano a usare la griglia della 209. Il profilo cel carica la griglia ridotta e la mappa esterna, senza l'atlante dei pavimenti.
- /pc/?lighting=classic disattiva gli shader di luce aggiuntivi. Restano le modifiche a modelli, materiali e prestazioni della 210.

## Rigenerazione facoltativa

Le mappe sono già pronte. Per rifare il calcolo dopo modifiche alla geometria, aggiornare le coordinate nei relativi script. Dalla radice del progetto, con Blender 5.3 nel PATH, eseguire le due operazioni in sessioni separate.

    blender -b --factory-startup --python-exit-code 1 -P bake210/villa.py
    blender -b --factory-startup --python-exit-code 1 -P bake210/cimitero.py

La griglia della 209 si rigenera con bake209.py e NumPy. Se cambia la pianta, rigenerare prima la griglia e poi l'atlante della villa. Gli script dei pavimenti e del terreno non modificano i GLB.

## Controlli

Controllati sintassi JavaScript, riferimenti dei moduli, mappe compresse, indici, dati UV, gerarchie, animazioni, matrici degli scheletri e 94 forme animate del pozzo. Il controllo UV cerca triangoli con area UV nulla o quasi nulla. Non misura la resa artistica dei materiali.
Il gioco non è stato avviato. Restano da verificare visivamente il movimento delle ante, lo sfarfallio nei punti critici, le luci in stereoscopia e i tempi di rendering. Su PC il pannello F8 mostra FPS, tempo GPU se disponibile e numero di triangoli.
