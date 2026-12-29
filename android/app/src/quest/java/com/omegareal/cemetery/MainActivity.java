package com.omegareal.cemetery;
import android.app.Activity;import android.os.Bundle;import android.content.Intent;import android.net.Uri;import android.widget.*;
public class MainActivity extends Activity {
 public void onCreate(Bundle b){super.onCreate(b);String url="https://stefys92.github.io/omegareal/vr/?v=342";try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url)));finish();}catch(Exception e){TextView t=new TextView(this);t.setText("Apri Meta Quest Browser: "+url);setContentView(t);}}
}