// Ajustes del front. El front elige solo a qué API llamar, según dónde esté corriendo:
//   - abierto en localhost / 127.0.0.1  -> tu back local (puerto 8080)
//   - publicado en cualquier otro sitio -> el back de Railway
(function () {
  const LOCAL_API = 'http://localhost:8080';
  const RAILWAY_API = 'https://tickethub-production-b2841789.up.railway.app';

  const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);

  // Para probar el front local contra Railway (o al revés) sin tocar el código, en la consola del navegador:
  //   localStorage.setItem('th-api-url', 'https://tickethub-production-b2841789.up.railway.app')
  // y para volver a lo normal:
  //   localStorage.removeItem('th-api-url')
  let override = null;
  try {
    override = localStorage.getItem('th-api-url');
  } catch (e) {
    /* sin storage disponible */
  }

  window.TH_CONFIG = {
    API_URL: override || (isLocal ? LOCAL_API : RAILWAY_API),
  };
})();
