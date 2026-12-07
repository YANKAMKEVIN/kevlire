import { describe, expect, it, vi } from 'vitest';
import { WEB_PRICE, createShop, playShop, webShop, type PlayBridge } from './shop';

const bridge = (over: Partial<PlayBridge> = {}): PlayBridge => ({
  prix: () => Promise.resolve({ prix: '14,99 €' }),
  acheter: () => Promise.resolve({ achete: true }),
  restaurer: () => Promise.resolve({ achete: false }),
  ...over,
});

describe('boutique web', () => {
  it('ouvre la page de paiement et attend un code', async () => {
    const open = vi.fn();
    const shop = webShop('https://exemple.test/acheter', open);
    expect(shop.open).toBe(true);
    expect(await shop.buy()).toBe('ouvert');
    expect(open).toHaveBeenCalledWith('https://exemple.test/acheter');
    expect(await shop.price()).toBe(WEB_PRICE);
    expect(await shop.restore()).toBe(false);
  });
  it('reste fermée sans adresse de paiement, ou avec une adresse non sécurisée', async () => {
    for (const url of [undefined, '', 'http://exemple.test', 'javascript:alert(1)']) {
      const open = vi.fn();
      const shop = webShop(url, open);
      expect(shop.open).toBe(false);
      expect(await shop.buy()).toBe('indisponible');
      expect(open).not.toHaveBeenCalled();
    }
  });
});

describe('boutique Google Play', () => {
  it('achète, annule et restaure par le pont natif', async () => {
    expect(await playShop(bridge()).buy()).toBe('achete');
    expect(await playShop(bridge({ acheter: () => Promise.resolve({ achete: false }) })).buy()).toBe('annule');
    expect(await playShop(bridge({ restaurer: () => Promise.resolve({ achete: true }) })).restore()).toBe(true);
    expect(await playShop(bridge()).restore()).toBe(false);
  });
  it('affiche le prix localisé du magasin', async () => {
    expect(await playShop(bridge({ prix: () => Promise.resolve({ prix: 'CHF 15.00' }) })).price()).toBe('CHF 15.00');
  });
  it('ne plante pas si le magasin est injoignable', async () => {
    const down = bridge({
      prix: () => Promise.reject(new Error('hors ligne')),
      acheter: () => Promise.reject(new Error('hors ligne')),
      restaurer: () => Promise.reject(new Error('hors ligne')),
    });
    const shop = playShop(down);
    expect(await shop.price()).toBe(WEB_PRICE);
    expect(await shop.buy()).toBe('indisponible');
    expect(await shop.restore()).toBe(false);
  });
});

describe('choix du canal', () => {
  it('prend Google Play quand l’appli Android fournit le pont', () => {
    const host = { Capacitor: { Plugins: { PlumeAchats: bridge() } } };
    expect(createShop(host, 'https://exemple.test', vi.fn()).kind).toBe('play');
  });
  it('prend le web sinon, même avec un pont incomplet', () => {
    expect(createShop({}, 'https://exemple.test', vi.fn()).kind).toBe('web');
    expect(createShop({ Capacitor: {} }, undefined, vi.fn()).kind).toBe('web');
    expect(createShop({ Capacitor: { Plugins: { PlumeAchats: { prix: () => null } } } }, undefined, vi.fn()).kind).toBe('web');
  });
});
