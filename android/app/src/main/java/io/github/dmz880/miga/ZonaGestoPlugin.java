package io.github.dmz880.miga;

import android.graphics.Rect;
import android.webkit.WebView;
import androidx.core.view.ViewCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Collections;
import java.util.List;

/**
 * Reserva un trozo del borde de la pantalla para que arrastrar la pestaña del menú no
 * dispare el gesto «atrás». Lo usa src/ui/zona-gesto.ts. Android respeta como mucho 200 dp
 * por borde (la pestaña mide 56) y antes de Android 10 no hay gesto que evitar.
 */
@CapacitorPlugin(name = "ZonaGesto")
public class ZonaGestoPlugin extends Plugin {

    @PluginMethod
    public void reservar(PluginCall call) {
        Float x = call.getFloat("x");
        Float y = call.getFloat("y");
        Float ancho = call.getFloat("ancho");
        Float alto = call.getFloat("alto");
        if (x == null || y == null || ancho == null || alto == null) {
            call.reject("Faltan medidas de la zona");
            return;
        }
        // Un px de CSS es un dp: la vista ocupa todo el ancho y no se puede ampliar
        float densidad = getContext().getResources().getDisplayMetrics().density;
        Rect zona = new Rect(
            (int) Math.floor(x * densidad),
            (int) Math.floor(y * densidad),
            (int) Math.ceil((x + ancho) * densidad),
            (int) Math.ceil((y + alto) * densidad)
        );
        aplicar(call, Collections.singletonList(zona));
    }

    @PluginMethod
    public void liberar(PluginCall call) {
        aplicar(call, Collections.emptyList());
    }

    private void aplicar(PluginCall call, List<Rect> zonas) {
        getActivity().runOnUiThread(() -> {
            WebView vista = getBridge().getWebView();
            if (vista != null) ViewCompat.setSystemGestureExclusionRects(vista, zonas);
            call.resolve();
        });
    }
}
