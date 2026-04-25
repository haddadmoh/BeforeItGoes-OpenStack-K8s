export const environment = {
  production: false,
  apiBaseUrl:  'http://localhost:9124/backend',
  wsBaseUrl:   'ws://localhost:9124/backend/ws',
  adminAppUrl: 'http://localhost:4201',

  // ─────────────────────────────────────────────────────────────────────────
  // TODO: remplacer par ta vraie clé Google Maps API
  //
  //  1. Va sur https://console.cloud.google.com/
  //  2. Crée un projet → APIs & Services → Activer :
  //       - Maps JavaScript API
  //       - Directions API
  //  3. Credentials → Create API Key → colle-la ici
  //
  // ⚠️ Ne committe JAMAIS une vraie clé dans git — utilise plutôt
  //    une variable d'environnement Angular via fileReplacements.
  // ─────────────────────────────────────────────────────────────────────────
  googleMapsApiKey: 'AIzaSyCfhcimdf25Pbd134fSavdV3K5Oh2YQxUY',
};
