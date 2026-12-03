package com.omegareal.cemetery;
import android.app.Activity;
import android.os.Bundle;
import android.view.View;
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
   @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){return loader.shouldInterceptRequest(request.getUrl());}
  });
  w.loadUrl("https://appassets.androidplatform.net/assets/index.html?mode=cel");
 }
}
