import { pageTitle } from 'ember-page-title';
import LoginPage from 'frontend/components/cuenta/login-page';

<template>
  {{pageTitle "Mi cuenta"}}
  <LoginPage @params={{@controller.params}} />
</template>
