package com.omegareal.cemetery;
import android.app.Activity;
import android.os.Bundle;
import android.util.Log;
import android.webkit.*;
import androidx.webkit.WebViewAssetLoader;
public class MainActivity extends Activity {
 public void onCreate(Bundle b){
  super.onCreate(b);
  getWindow().getDecorView().setSystemUiVisibility(5894);
  WebView w=new WebView(this);setContentView(w);
  w.getSettings().setJavaScriptEnabled(true);
  w.getSettings().setDomStorageEnabled(true);
  w.getSettings().setMediaPlaybackRequiresUserGesture(true);
  w.getSettings().setAllowFileAccess(false);
  WebViewAssetLoader loader=new WebViewAssetLoader.Builder().addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
  w.setWebViewClient(new WebViewClient(){
   @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
    WebResourceResponse response=loader.shouldInterceptRequest(request.getUrl());
    String path=request.getUrl().getPath();
    if(response!=null&&path!=null&&path.endsWith(".mjs"))response.setMimeType("text/javascript");
    return response;
   }
  });
  w.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onConsoleMessage(ConsoleMessage message){
    if("OmegaReal menu ready".equals(message.message()))Log.i("OmegaReal",message.message());
    return super.onConsoleMessage(message);
   }
  });
  w.loadUrl("https://appassets.androidplatform.net/assets/index.html?mode=cel");
 }
}
