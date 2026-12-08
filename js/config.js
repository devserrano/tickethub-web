// Dirección de la API según dónde se abra la aplicación.
(function () {
  const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
  window.TH_CONFIG = {
    API_URL: isLocal ? 'http://localhost:8080' : 'https://tickethub-production-b2841789.up.railway.app',
  };
})();
