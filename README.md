# OmegaReal — Il cimitero nella nebbia
Scene V18. PC: WASD, mouse drag. Phone: left touch joystick, drag to look. Quest Browser: Enter VR, left stick moves, right stick snap turns.
The Quest APK is a browser launcher, NOT a native OpenXR app. The phone APK is a WebView wrapper. Quest requires the GitHub Pages site to be enabled (main / root). All versions currently require internet for Three.js CDN.
PC: npm install; npm run dist.
Android: Gradle 8.9, JDK 17, Android SDK 35; copy index.html to android/app/src/main/assets/index.html; cd android; gradle assembleDebug. Debug-signed APKs, not store releases.
No hardware validation yet.