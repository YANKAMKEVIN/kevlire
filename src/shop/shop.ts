/**
 * La boutique : comment un parent obtient la version complète.
 *
 * Deux canaux, derrière la même interface :
 *  - « web » : achat sur une page de paiement, qui remet un code de déblocage ;
 *  - « play » : achat intégré Google Play, obligatoire pour l'appli du Play Store.
 */
export const WEB_PRICE = '14,99 €';

export type BuyResult = 'achete' | 'ouvert' | 'annule' | 'indisponible';

export interface Shop {
  readonly kind: 'web' | 'play';
  /** Faux tant que la vente n'est pas ouverte sur ce canal. */
  readonly open: boolean;
  price(): Promise<string>;
  /** « ouvert » : la page de paiement s'est ouverte, le déblocage viendra d'un code. */
  buy(): Promise<BuyResult>;
  /** Retrouve un achat déjà fait (changement de téléphone). Toujours faux sur le web. */
  restore(): Promise<boolean>;
}

/**
 * Pont natif attendu dans l'appli Android (plugin Capacitor « PlumeAchats »).
 * Le produit est un achat unique, non consommable.
 */
export interface PlayBridge {
  prix(): Promise<{ prix: string }>;
  acheter(): Promise<{ achete: boolean }>;
  restaurer(): Promise<{ achete: boolean }>;
}

export function webShop(buyUrl: string | undefined, openUrl: (url: string) => void): Shop {
  const url = buyUrl && /^https:\/\//.test(buyUrl) ? buyUrl : null;
  return {
    kind: 'web',
    open: url !== null,
    price: () => Promise.resolve(WEB_PRICE),
    buy: () => {
      if (!url) return Promise.resolve('indisponible');
      openUrl(url);
      return Promise.resolve('ouvert');
    },
    restore: () => Promise.resolve(false),
  };
}

export function playShop(bridge: PlayBridge): Shop {
  return {
    kind: 'play',
    open: true,
    price: async () => {
      try {
        return (await bridge.prix()).prix || WEB_PRICE;
      } catch {
        return WEB_PRICE;
      }
    },
    buy: async () => {
      try {
        return (await bridge.acheter()).achete ? 'achete' : 'annule';
      } catch {
        return 'indisponible';
      }
    },
    restore: async () => {
      try {
        return (await bridge.restaurer()).achete;
      } catch {
        return false;
      }
    },
  };
}

interface CapacitorHost {
  readonly Capacitor?: { readonly Plugins?: { readonly PlumeAchats?: unknown } };
}

function isBridge(b: unknown): b is PlayBridge {
  const o = b as Partial<PlayBridge> | undefined;
  return typeof o?.prix === 'function' && typeof o.acheter === 'function' && typeof o.restaurer === 'function';
}

/** Choisit le canal : Google Play si l'appli Android fournit le pont, sinon le web. */
export function createShop(host: object, buyUrl: string | undefined, openUrl: (url: string) => void): Shop {
  const bridge = (host as CapacitorHost).Capacitor?.Plugins?.PlumeAchats;
  return isBridge(bridge) ? playShop(bridge) : webShop(buyUrl, openUrl);
}
