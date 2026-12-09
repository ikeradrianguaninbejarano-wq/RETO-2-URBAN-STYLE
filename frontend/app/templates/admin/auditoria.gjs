import { pageTitle } from 'ember-page-title';
import WorkspaceBack from 'frontend/components/admin/workspace-back';
import ModuleHeading from 'frontend/components/admin/module-heading';
import DataTable from 'frontend/components/ui/data-table';
import UxPages from 'frontend/components/ui/ux-pages';

<template>
  {{pageTitle "Auditoría"}}
  <section class="section wrap" id="panel-content">
    <WorkspaceBack />
    <ModuleHeading
      @title="Historial de operaciones"
      @description="Registro de responsables y acciones. Los detalles privados permanecen fuera de este listado."
    />
    <DataTable @rows={{@model.result.data}} @caption="Auditoría" />
    <UxPages
      @pagination={{@model.result.pagination}}
      @onPage={{@controller.goTo}}
    />
  </section>
</template>
