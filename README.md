# OmegaReal — Il cimitero nella nebbia
Scene V108 with DevLAN. PC: WASD, mouse drag. Phone: left touch joystick, drag to look. Quest Browser: Enter VR, left stick moves, right stick snap turns.
The Quest APK is a browser launcher, NOT a native OpenXR app. The phone APK is a WebView wrapper. Quest requires the GitHub Pages site to be enabled (main / root). The hosted game loads Three.js from the CDN. The Windows and Android phone builds bundle Three.js locally.
PC: npm install; npm run dist.
Android: Gradle 8.9, JDK 17, Android SDK 35. Follow the Android workflow’s asset-bundling step before running `gradle assembleDebug`. The release workflow checks that the signed phone APK reaches the menu.
No hardware validation yet.