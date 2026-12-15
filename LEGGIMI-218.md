# La Villa di Sangue 4 · Il cimitero perduto · V218

Estrai tutta la cartella 218 e apri Avvia-OmegaReal.bat su PC. Il launcher usa Python e, come la 216, carica Three.js dal CDN. La 218 parte dalla 216 e conserva la carrozza. La cartella sperimentale 217 del cielo rimane separata.

## Il capanno del custode

Le ante aperte scorrono su una guida in ferro. La nuova facciata ha intonaco a calce, pietra, assi dipinte, staffe metalliche e maniglie in ottone. Il pavimento è in lastre sfalsate con bordi smussati. Ho orientato la venatura lungo gli stipiti, le diagonali e le traverse. Le tegole si trovano sopra il tavolato. Sotto il tetto ci sono capriate, saette e piastre imbullonate. Ho mantenuto il riparo dalla pioggia della versione precedente.

Nel laboratorio trovi un tavolo da lavoro con morsa, registro, matita e vasi, un banco sotto il finestrone, attrezzi appesi, ripiani, bottiglie e casse. La pala da raccogliere si trova a sinistra entrando, accanto agli attrezzi lunghi.

Punta uno dei cinque cassetti sotto la finestra. Usa E, il grilletto VR o il tocco per aprire e chiudere. Se sei molto vicino al frontale il cassetto si ferma e completa l'apertura quando ti allontani. Il salvataggio conserva i cinque stati separatamente. Le partite precedenti iniziano con i cassetti chiusi. Gli oggetti nei cassetti sono di scena.

## Luce e prestazioni

La lampada centrale, quella sul banco e le due applique hanno luce precalcolata in Blender. Le ombre e l'occlusione sono campionate con raggi sulla geometria statica e memorizzate nella seconda coppia di coordinate UV. I cassetti ricevono la luce precalcolata e quella dinamica della lanterna. La loro apertura non ricalcola le ombre statiche. Il finestrone ha vetro semitrasparente e montanti separati.

Il capanno usa materiali condivisi e passa a una versione semplificata in lontananza. I dettagli interni vengono nascosti in base alla distanza. Il sistema esclude i gruppi mobili dal calcolo delle ombre fisse. I due nuovi modelli sono in assets/models/capanno-218.glb e assets/models/lanterna-218.glb.

## Lanterna

Il modello nella carrozza e quello trasportato condividono la geometria. La nuova lanterna ha impugnatura con perni, sfiati, vetro curvo, gabbia in ottone, candela con colature e stoppino. Durante l'accensione lo sportellino si apre prima che arrivi il fiammifero e si richiude dopo il ritiro. Restano necessari i fiammiferi.

## Controlli svolti

Ho verificato i due modelli esportati, gli UV, i dati di illuminazione, lo spazio di apertura dei cassetti, lo sportellino della lanterna e i riferimenti tra moduli. Le immagini separate sono render Blender di presentazione. Il gioco non è stato avviato. Restano da verificare sui dispositivi la resa finale, i comandi e gli FPS.
