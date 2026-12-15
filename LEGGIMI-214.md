# La Villa di Sangue 4 · Il cimitero perduto · 214

Estrai tutta la cartella 214 e apri Avvia-OmegaReal.bat. La versione 214 include le modifiche della 213 e può essere usata da sola. Come nella 212, per il launcher PC servono Python e il collegamento al CDN di Three.js.

## Piazzale della carrozza

Ora i nove alberi attorno alla villa hanno la stessa posizione in tutti i profili. Il visore autonomo e lo smartphone utilizzano chiome più leggere e tronchi semplificati per gli alberi secondari. In VR la posizione delle collisioni segue quella dei tronchi aggiornati.

Ho aumentato i ciuffi alla base del muro e attorno agli alberi dietro la carrozza. I nuovi ciuffi vicini hanno 11 fili su PC, 10 su PC VR e 7 sui profili leggeri. Su PC e PC VR i fili secondari scendono gradualmente tra 4,8 e 7 metri, così a distanza il motore disegna solo i quattro fili principali per ciuffo. I profili leggeri hanno un unico livello con un triangolo per filo. I raggi massimi sono 14, 12 e 9 metri.

I nuovi fili d'erba sono raggruppati in un massimo di due gruppi per vista e il motore aggiorna l'elenco soltanto dopo uno spostamento di 36 cm. Il vento e la dissolvenza sono continui. Le luci precalcolate della villa e del cimitero rimangono invariate.

## Controlli

Il controllo dei dati di posizionamento ha confrontato PC, PC VR, VR autonomo e telefono. Ho verificato la coerenza degli indici dei fili, le esclusioni sul piazzale, le mappe del paesaggio, i moduli e i dati precalcolati. Gli shader dei materiali sono stati compilati separatamente su OpenGL.

La prova nel gioco è riservata a te. Per il confronto più utile usa la stessa visuale della foto originale, con carrozza al centro, alberi a sinistra e muro a destra, senza un lampo in corso. Il contatore F9 aiuta a confrontare anche i tempi dei fotogrammi.
