'use strict';

// Variables de entorno (se leen al construir):
//   API_URL  URL de la API REST (por defecto, el backend local)
//   ROOT_URL Carpeta donde se publica (GitHub Pages: /UrbanStyle-frontend/)
module.exports = function (environment) {
  const ENV = {
    modulePrefix: 'frontend',
    environment,
    rootURL: process.env.ROOT_URL || '/',
    // Rutas con # para que GitHub Pages y Render no devuelvan 404 al recargar
    locationType: 'hash',
    EmberENV: {
      EXTEND_PROTOTYPES: false,
      FEATURES: {},
    },
    APP: {
      API_URL: process.env.API_URL || 'http://localhost:5050/api/v1',
    },
  };

  if (environment === 'test') {
    ENV.locationType = 'none';
    ENV.APP.LOG_ACTIVE_GENERATION = false;
    ENV.APP.LOG_VIEW_LOOKUPS = false;
    ENV.APP.rootElement = '#ember-testing';
    ENV.APP.autoboot = false;
    ENV.APP.API_URL = 'http://api.test/api/v1';
  }

  return ENV;
};
