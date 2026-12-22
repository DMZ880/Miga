package io.github.dmz880.miga;

import android.graphics.Color;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Los plugins propios se registran antes de que arranque el WebView
        registerPlugin(ZonaGestoPlugin.class);
        registerPlugin(TemaPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Hasta que la app se pinta se ve el fondo de la ventana, no el blanco del WebView
        if (getBridge() != null) getBridge().getWebView().setBackgroundColor(Color.TRANSPARENT);
    }
}
