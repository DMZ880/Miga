package io.github.dmz880.miga;

import android.app.UiModeManager;
import android.graphics.Color;
import android.os.Build;
import androidx.appcompat.app.AppCompatDelegate;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Pone la ventana de Android en el modo elegido en Perfil: su fondo es lo que se ve tras las
 * barras del sistema cuando el WebView no pinta debajo de ellas (versiones anteriores a la
 * 140). Lo usa src/diseno/tema.ts. Desde Android 12 el sistema lo recuerda y el splash
 * también lo sigue; antes, el splash va con el modo del móvil.
 */
@CapacitorPlugin(name = "Tema")
public class TemaPlugin extends Plugin {

    @PluginMethod
    public void elegir(PluginCall call) {
        String modo = call.getString("modo", "sistema");
        getActivity().runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                int noche = switch (modo) {
                    case "claro" -> UiModeManager.MODE_NIGHT_NO;
                    case "oscuro" -> UiModeManager.MODE_NIGHT_YES;
                    // Para una app, «auto» es dejar de forzarlo y seguir al móvil
                    default -> UiModeManager.MODE_NIGHT_AUTO;
                };
                getContext().getSystemService(UiModeManager.class).setApplicationNightMode(noche);
            } else {
                int noche = switch (modo) {
                    case "claro" -> AppCompatDelegate.MODE_NIGHT_NO;
                    case "oscuro" -> AppCompatDelegate.MODE_NIGHT_YES;
                    default -> AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM;
                };
                getActivity().getDelegate().setLocalNightMode(noche);
            }
            call.resolve();
        });
    }

    /** Fondo negro tras las barras, para la cámara. SystemBars.setStyle repone el del tema. */
    @PluginMethod
    public void oscurecer(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            getActivity().getWindow().getDecorView().setBackgroundColor(Color.BLACK);
            call.resolve();
        });
    }
}
