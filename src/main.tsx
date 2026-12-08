import { Capacitor } from '@capacitor/core';
import { render } from 'preact';
import '@fontsource/andika/latin-400.css';
import '@fontsource/andika/latin-700.css';
import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-800.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/composants.css';
import './styles/exercices.css';
import './styles/ecrans.css';
import './styles/parent.css';
import { App } from './app/App';
import { browserStore, load } from './save/storage';

const store = browserStore();
render(<App store={store} initial={load(store)} />, document.getElementById('app')!);

// Hors ligne : service worker dans le navigateur ; l'appli Android embarque déjà tous ses fichiers.
if ('serviceWorker' in navigator && import.meta.env.PROD && !Capacitor.isNativePlatform() && !new URLSearchParams(location.search).has('e2e')) {
  void import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }));
}
