# La Villa di Sangue 4 · Il cimitero perduto · 216

Estrai tutta la cartella 216 e apri Avvia-OmegaReal.bat. La versione 216 comprende il paesaggio della 215 e la nuova carrozza. La 215 può rimanere nella sua cartella. Come prima servono Python e il collegamento al CDN di Three.js per il launcher PC.

## Carrozza del custode

Ho mantenuto il modello di base e la posizione della carrozza. Le pedane ora passano fra le ruote, con supporti in ferro, barre antiscivolo e bordi di ottone. Il nuovo profilo comprende parafanghi sagomati, coprimozzi con bulloni, cornici, puntali e due fanali decorativi spenti. Le tendine raccolte sono in velluto granata. Ho aggiunto i due vetri che mancavano alle estremità e applicato la patina dei cristalli ai finestrini.

La clessidra in rilievo, le foglie ornamentali, la maniglia e le piastre mobili delle cerniere seguono lo sportello. Ho integrato soglia e cerniere direttamente nel GLB, eliminando le precedenti copie generate dal motore. La lanterna raccoglibile rimane un oggetto di gioco separato, ora appoggiato appena sopra il piano interno. I comandi per aprire e raccogliere sono invariati.

## Modello e prestazioni

Il modello del gioco si trova in assets/models/carrozza-custode.glb. Le aggiunte sono divise in quattro gruppi, per un totale di 10.960 triangoli aggiuntivi nel GLB. Le parti opache nuove hanno l'occlusione precalcolata nei colori dei vertici. I fanali non aggiungono sorgenti di luce dinamica. Le immagini di anteprima e il file .blend sono forniti separatamente e non sono necessari per giocare.

## Controlli

Ho reimportato il GLB in Blender, controllato le dimensioni dei gruppi e verificato in 87 posizioni la rotazione dello sportello attorno al perno usato dal motore. I contatti fra i gruppi mobili e quelli fissi sono confinati alle cerniere. Ho controllato geometria, UV, gerarchie del modello, sintassi e riferimenti dei moduli. Il gioco non è stato avviato. Restano da verificare sui dispositivi la resa sotto la pioggia, l'accesso, la raccolta della lanterna e gli FPS.
