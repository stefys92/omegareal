# La Villa di Sangue 4 · Il cimitero perduto · 212

Estrarre tutta la cartella 212 e usare Avvia-OmegaReal.bat al suo interno. La versione 211 rimane separata.

## Scena

Il file assets/models/dettagli-212.glb include 15 gruppi decorativi, 7.072 triangoli, una superficie condivisa e colori con occlusione precalcolata in Blender Cycles. Il motore mostra le decorazioni vicine in base al piano e alla distanza, con una soglia di ingresso di 10 metri su PC, 8 in modalità VR e 6 in modalità cellulare. I gruppi non hanno collisioni o ombre dinamiche. Non sono oggetti di missione.
Il file sorgente Dettagli-212.blend viene fornito a parte. I gruppi mantengono le coordinate del mondo di gioco. Per esplorare il file in Blender selezionare un gruppo nell'Outliner e usare il punto del tastierino numerico per inquadrarlo.

## Finestre e capanno

Il davanzale poggia sulla muratura ribassata. Il telaio ha una battuta separata e copre i bordi dei vetri. I riflessi sui vetri delle finestre sono più tenui.
Il ritaglio della pioggia segue le due falde del capanno. L'ambiente esterno rimane visibile dalla porta. All'interno vengono attenuati il suono della pioggia, il vento ambientale e i lampi. Le foglie trasportate dal vento e la foschia bassa sono escluse dal vano.

## Animazioni

La lanterna si accende con sfregamento del fiammifero, scintille, passaggio della fiamma allo stoppino e un filo di fumo. L'animazione delle cesoie usa la geometria alleggerita ricavata dal modello originale e ne condivide il materiale. Una deformazione animata avvicina le impugnature e le ganasce. Il modello semplice resta disponibile in caso di mancato caricamento.
La chiave entra nella serratura e ruota con il cilindro. Gli archi dei lucchetti si muovono prima della caduta. Sono stati rivisti anche i sei lumini, il movimento del coperchio del sarcofago e l'apertura sfalsata dei cancelli. I segnali sonori rispettano l'audio del gioco. Le vibrazioni dipendono dal supporto dei controller VR.

## Controlli svolti

Sintassi dei moduli, riferimenti locali, UV, gerarchie e animazioni dei GLB, reimportazione in Blender delle nuove decorazioni, dati baked e integrità del pacchetto. Nessuna esecuzione del gioco. Restano da verificare sui dispositivi lo sfarfallio visto dal bagno, la pioggia all'ingresso del capanno, la resa delle interazioni e gli FPS.
