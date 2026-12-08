package dev.kevin.kevlire;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Pont « PlumeAchats » : achat unique, non consommable, de la version complète de Plume
 * par Google Play Billing. Contrat côté web (src/shop) :
 *   prix()     -> { prix: "14,99 €" }   prix localisé du Play Store
 *   acheter()  -> { achete: boolean }   ouvre la feuille d'achat de Google Play
 *   restaurer()-> { achete: boolean }   achat déjà fait sur ce compte Google (réinstallation)
 * L'appli n'affiche l'achat que dans l'espace parents, derrière la barrière parentale.
 */
@CapacitorPlugin(name = "PlumeAchats")
public class PlumeAchatsPlugin extends Plugin {

    static final String PRODUIT = "version_complete";

    private BillingClient client;
    private ProductDetails produit;
    /** Appel acheter() en attente du résultat de la feuille d'achat. */
    private PluginCall achatEnCours;

    @Override
    public void load() {
        client = BillingClient.newBuilder(getContext())
            .setListener((resultat, achats) -> surAchats(resultat, achats))
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
    }

    @Override
    protected void handleOnDestroy() {
        if (client != null) client.endConnection();
    }

    /** Lance `ensuite` une fois connecté à Google Play, ou rejette l'appel. */
    private void connecte(PluginCall call, Runnable ensuite) {
        if (client.isReady()) {
            ensuite.run();
            return;
        }
        client.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult r) {
                if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) ensuite.run();
                else call.reject("Google Play indisponible (" + r.getResponseCode() + ")");
            }

            @Override
            public void onBillingServiceDisconnected() {
                // Reconnexion automatique (enableAutoServiceReconnection).
            }
        });
    }

    /** Fiche du produit « version_complete », chargée une fois. */
    private void details(PluginCall call, Runnable ensuite) {
        if (produit != null) {
            ensuite.run();
            return;
        }
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
            .setProductList(Collections.singletonList(
                QueryProductDetailsParams.Product.newBuilder()
                    .setProductId(PRODUIT)
                    .setProductType(BillingClient.ProductType.INAPP)
                    .build()))
            .build();
        client.queryProductDetailsAsync(params, (r, resultat) -> {
            List<ProductDetails> liste = resultat.getProductDetailsList();
            if (r.getResponseCode() != BillingClient.BillingResponseCode.OK || liste.isEmpty()) {
                call.reject("Produit « " + PRODUIT + " » introuvable sur Google Play");
                return;
            }
            produit = liste.get(0);
            ensuite.run();
        });
    }

    @PluginMethod
    public void prix(PluginCall call) {
        connecte(call, () -> details(call, () -> {
            ProductDetails.OneTimePurchaseOfferDetails offre = produit.getOneTimePurchaseOfferDetails();
            JSObject ret = new JSObject();
            ret.put("prix", offre != null ? offre.getFormattedPrice() : "");
            call.resolve(ret);
        }));
    }

    @PluginMethod
    public void acheter(PluginCall call) {
        if (achatEnCours != null) {
            call.reject("Un achat est déjà en cours");
            return;
        }
        connecte(call, () -> details(call, () -> getActivity().runOnUiThread(() -> {
            List<BillingFlowParams.ProductDetailsParams> lignes = new ArrayList<>();
            lignes.add(BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(produit).build());
            BillingFlowParams flux = BillingFlowParams.newBuilder().setProductDetailsParamsList(lignes).build();
            achatEnCours = call;
            call.setKeepAlive(true);
            BillingResult r = client.launchBillingFlow(getActivity(), flux);
            if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                terminer(r.getResponseCode() == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED);
            }
        })));
    }

    @PluginMethod
    public void restaurer(PluginCall call) {
        connecte(call, () -> client.queryPurchasesAsync(
            QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
            (r, achats) -> {
                boolean achete = false;
                for (Purchase p : achats) {
                    if (contientProduit(p) && p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                        achete = true;
                        reconnaitre(p);
                    }
                }
                JSObject ret = new JSObject();
                ret.put("achete", achete);
                call.resolve(ret);
            }));
    }

    /** Résultat de la feuille d'achat. */
    private void surAchats(BillingResult r, List<Purchase> achats) {
        int code = r.getResponseCode();
        if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            terminer(true);
            return;
        }
        boolean achete = false;
        if (code == BillingClient.BillingResponseCode.OK && achats != null) {
            for (Purchase p : achats) {
                if (contientProduit(p) && p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                    achete = true;
                    reconnaitre(p);
                }
            }
        }
        // Annulé, en attente (paiement différé) ou erreur : pas encore acheté.
        terminer(achete);
    }

    private void terminer(boolean achete) {
        PluginCall call = achatEnCours;
        achatEnCours = null;
        if (call == null) return;
        JSObject ret = new JSObject();
        ret.put("achete", achete);
        call.resolve(ret);
        call.setKeepAlive(false);
        getBridge().releaseCall(call);
    }

    private static boolean contientProduit(Purchase p) {
        return p.getProducts().contains(PRODUIT);
    }

    /** Google rembourse un achat non reconnu sous trois jours : on le reconnaît toujours. */
    private void reconnaitre(Purchase p) {
        if (p.isAcknowledged()) return;
        client.acknowledgePurchase(
            AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build(),
            r -> { });
    }
}
