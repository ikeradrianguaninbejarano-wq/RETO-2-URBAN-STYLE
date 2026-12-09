import { pageTitle } from 'ember-page-title';
import LoginPage from 'frontend/components/cuenta/login-page';

<template>
  {{pageTitle "Acceso del personal"}}
  <LoginPage @staff={{true}} @params={{@controller.params}} />
</template>
