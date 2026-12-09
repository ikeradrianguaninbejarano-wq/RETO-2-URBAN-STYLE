// Bootstrap 5 (rúbrica) en una capa de menor prioridad.
import './styles/bootstrap.css';
// Diseño original de Urban Style, cargado después de Bootstrap para conservar su identidad.
import './styles/urban/css/styles.css';
// Estilos del panel, facturas e impresión (en el proyecto anterior se cargaban en admin/ y cliente/).
import './styles/urban/css/business.css';
import './styles/app.css';
import Application from '@ember/application';
import compatModules from '@embroider/virtual/compat-modules';
import Resolver from 'ember-resolver';
import loadInitializers from 'ember-load-initializers';
import config from 'frontend/config/environment';
import { importSync, isDevelopingApp, macroCondition } from '@embroider/macros';
import setupInspector from '@embroider/legacy-inspector-support/ember-source-4.12';

if (macroCondition(isDevelopingApp())) {
  importSync('./deprecation-workflow');
}

export default class App extends Application {
  modulePrefix = config.modulePrefix;
  podModulePrefix = config.podModulePrefix;
  Resolver = Resolver.withModules(compatModules);
  inspector = setupInspector(this);
}

loadInitializers(App, config.modulePrefix, compatModules);
