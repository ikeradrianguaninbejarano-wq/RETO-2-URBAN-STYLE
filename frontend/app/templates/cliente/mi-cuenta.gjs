import { pageTitle } from 'ember-page-title';
import CustomerAccount from 'frontend/components/cuenta/customer-account';
import ProfileForms from 'frontend/components/cuenta/profile-forms';

<template>
  {{pageTitle "Mi cuenta"}}
  <section class="section wrap" id="auth-content">
    {{#if @model.user}}
      {{#if @model.staff}}
        <ProfileForms @user={{@model.user}} @staff={{true}} />
      {{else}}
        <CustomerAccount @user={{@model.user}} @tab={{@model.tab}} />
      {{/if}}
    {{/if}}
  </section>
</template>
