package dev.kevin.kevlire;

import android.os.Bundle;
import android.view.KeyEvent;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

/**
 * Plume sur Android.
 *
 * Bouton (ou geste) retour et mise en arrière-plan : envoyés à l'appli sous forme d'événements
 * du document (« plumeretour », « plumepause »), gérés dans src/native/natif.ts : chaque écran
 * remonte d'un cran, l'accueil ferme l'appli, la voix se tait en arrière-plan.
 *
 * Achat de la version complète : pont PlumeAchats (Google Play Billing), enregistré ici.
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(PlumeAchatsPlugin.class);
        super.onCreate(savedInstanceState);
        // Ajouté après celui de Capacitor : c'est lui qui répond (le dernier ajouté passe devant).
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                envoyer("plumeretour");
            }
        });
    }

    @Override
    public void onPause() {
        super.onPause();
        envoyer("plumepause");
    }

    /** Touche retour (boutons de navigation, adb) : la WebView la garderait pour elle. */
    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getKeyCode() == KeyEvent.KEYCODE_BACK) {
            if (event.getAction() == KeyEvent.ACTION_UP && !event.isCanceled()) {
                getOnBackPressedDispatcher().onBackPressed();
            }
            return true;
        }
        return super.dispatchKeyEvent(event);
    }

    private void envoyer(String nom) {
        if (bridge == null) return;
        bridge.eval("window.Capacitor && window.Capacitor.triggerEvent && window.Capacitor.triggerEvent('" + nom + "', 'document')", (v) -> {});
    }
}
