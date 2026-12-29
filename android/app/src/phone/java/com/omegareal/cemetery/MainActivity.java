package com.omegareal.cemetery;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;
import android.net.Uri;
import android.util.Log;
import android.view.View;
import android.webkit.*;

public class MainActivity extends Activity {
    private static final String GAME = "https://stefys92.github.io/omegareal/index.html?mode=cel&v=337";
    private WebView web;
    private AlertDialog connectionError;
    private int loadGeneration;
    private boolean menuReady;

    private void fullscreen() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN |
            View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE |
            View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
    private void loadGame() {
        loadGeneration++;
        menuReady = false;
        web.loadUrl(GAME + "&launch=" + System.currentTimeMillis());
    }
    // The published web build may not emit the local APK's console readiness signal.
    // Confirm the real menu is visible and the boot screen has completed.
    private void checkMenuReady(final int generation) {
        if (web == null || isFinishing() || menuReady || generation != loadGeneration) return;
        web.evaluateJavascript("(function(){var boot=document.getElementById('villa-boot');var menu=document.getElementById('villa-menu');return !!(boot&&boot.hidden&&menu&&!menu.hidden&&menu.getClientRects().length>0&&menu.querySelector('button'));})()", result -> {
            if (web == null || isFinishing() || generation != loadGeneration || menuReady) return;
            if ("true".equals(result)) {
                menuReady = true;
                Log.i("OmegaReal", "OmegaReal menu ready");
            } else {
                web.postDelayed(() -> checkMenuReady(generation), 1500);
            }
        });
    }
    private void showConnectionError() {
        if (isFinishing() || (connectionError != null && connectionError.isShowing())) return;
        connectionError = new AlertDialog.Builder(this)
            .setTitle("Connessione al gioco")
            .setMessage("Impossibile caricare il gioco online. Controlla la rete e riprova.")
            .setPositiveButton("Riprova", (d, w) -> loadGame())
            .setNegativeButton("Esci", (d, w) -> finish())
            .setCancelable(false).show();
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        fullscreen();
        web = new WebView(this);
        setContentView(web);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                return request.isForMainFrame() && !("https".equals(u.getScheme()) &&
                    "stefys92.github.io".equals(u.getHost()) && u.getPath() != null &&
                    u.getPath().startsWith("/omegareal/"));
            }
            @Override public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                Uri u = Uri.parse(url);
                if ("https".equals(u.getScheme()) && "stefys92.github.io".equals(u.getHost()) && u.getPath() != null && u.getPath().startsWith("/omegareal/")) checkMenuReady(loadGeneration);
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    Log.e("OmegaReal", "Page load error: " + error.getDescription());
                    showConnectionError();
                }
            }
            @Override public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse error) {
                if (request.isForMainFrame()) {
                    Log.e("OmegaReal", "Page HTTP error: " + error.getStatusCode());
                    showConnectionError();
                }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage message) {
                if (message.messageLevel() == ConsoleMessage.MessageLevel.ERROR) Log.e("OmegaReal", message.message());
                return super.onConsoleMessage(message);
            }
        });
        loadGame();
    }
    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) fullscreen();
    }
    @Override protected void onPause() { super.onPause(); if (web != null) web.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() { if (web != null) { loadGeneration++; web.stopLoading(); web.destroy(); web = null; } super.onDestroy(); }
}
