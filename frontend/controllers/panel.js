import { requireSession, loginUrl } from './auth.js';
import { hasPermission } from '../models/session.js';
import { loadManagedProducts, loadCategories, createManagedProduct, updateManagedProduct, deactivateManagedProduct, uploadManagedProductImage } from '../models/catalog.js';
import * as model from '../models/users.js';
import { usersView } from '../views/users.js';
import { managedProductsView } from '../views/managed-products.js';
import { $, feedback, fail } from './ui.js';
import { workspaceFor } from '../models/workspace.js';
import { workspaceHome } from '../views/workspace.js';
import { watchStockAlerts } from './stock-alerts.js';
export async function panel() {
  const user = await requireSession('panel.html'); if (!user) return;
  if (!hasPermission(user, 'panel')) { feedback('Esta cuenta no tiene acceso al panel del personal.', true); return; }
  $('#panel-content').innerHTML = workspaceHome(user, workspaceFor(user));
  if (['#product-management', '#user-management'].includes(location.hash)) {
    const details = $('#workspace-catalog'); if (details) details.open = true;
  }
  window.addEventListener('hashchange',()=>{if(['#product-management','#user-management'].includes(location.hash)){const details=$('#workspace-catalog');if(details)details.open=true;}});
  $('#panel-content').addEventListener('click', event => {
    const link = event.target.closest('a[href="#product-management"], a[href="#user-management"]');
    if (link) { const details = $('#workspace-catalog'); if (details) details.open = true; }
  });
  const handleError = error => { if (error.status === 401) location.replace(loginUrl('panel.html')); else fail(error); };
  if (hasPermission(user,'inventory')) watchStockAlerts('#workspace-stock-alerts',true,error=>{const box=$('#workspace-stock-alerts');if(box)box.textContent='No se pudieron consultar las alertas de inventario.';handleError(error);});
  if ($('#user-management')) {
    const refresh = async () => {
      const [users, roles, assignments] = await Promise.all([model.loadUsers(), model.loadRoles(), model.loadAssignments()]);
      $('#user-management').innerHTML = usersView(users, roles, assignments);
    };
    $('#user-management').addEventListener('submit', async event => {
      event.preventDefault(); const form = event.target; if (!form.reportValidity()) return;
      const button = form.querySelector('[type="submit"]'); button.disabled = true;
      try {
        const values = new FormData(form), data = Object.fromEntries(values);
        if (form.id === 'staff-create') { data.roles = values.getAll('roles'); if (!data.roles.length) throw new Error('Selecciona al menos una función.'); await model.createStaff(data); }
        if (form.id === 'role-assign') await model.addAssignment(Number(data.userId), Number(data.roleId));
        await refresh(); feedback('Cambios guardados. La cuenta afectada deberá iniciar sesión de nuevo si cambió su acceso.');
      } catch (error) { handleError(error); } finally { button.disabled = false; }
    });
    $('#user-management').addEventListener('click', async event => {
      const button = event.target.closest('button'); if (!button) return;
      if (!button.dataset.userId && !button.dataset.removeUser) return;
      button.disabled = true;
      try {
        if (button.dataset.userId) await model.changeActive(Number(button.dataset.userId), button.dataset.active === 'true');
        else await model.removeAssignment(Number(button.dataset.removeUser), Number(button.dataset.removeRole));
        await refresh(); feedback('Acceso actualizado.');
      } catch (error) { handleError(error); } finally { button.disabled = false; }
    });
    await refresh();
  }
  if ($('#product-management')) {
    const refreshProducts = async () => {
      const [products, categories] = await Promise.all([loadManagedProducts(), loadCategories()]);
      $('#product-management').innerHTML = managedProductsView(products, categories);
    };
    $('#product-management').addEventListener('submit', async event => {
      const form = event.target;
      if (!form.matches('#managed-product-create, [data-product-edit], [data-product-image]')) return;
      event.preventDefault();
      if (!form.reportValidity()) return;
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      try {
        const values = new FormData(form);
        if (form.hasAttribute('data-product-image')) {
          await uploadManagedProductImage(Number(form.dataset.productImage), values.get('image'), String(values.get('alt')), values.get('principal') === 'on');
          await refreshProducts();
          feedback('Imagen guardada. Ya está disponible en el catálogo.');
          document.querySelector(`[data-product-image="${form.dataset.productImage}"] input[type="file"]`)?.focus();
          return;
        }
        const data = {
          name: String(values.get('name')).trim(),
          description: String(values.get('description')).trim(),
          price: Number(values.get('price')),
        };
        if (form.id === 'managed-product-create') {
          data.categoryId = Number(values.get('categoryId'));
          data.brandId = Number(values.get('brandId'));
          await createManagedProduct(data);
          feedback('Producto creado. El precio público se calculará con el IVA vigente.');
        } else {
          await updateManagedProduct(Number(form.dataset.productEdit), data);
          feedback('Producto actualizado.');
        }
        await refreshProducts();
      } catch (error) { handleError(error); }
      finally { button.disabled = false; }
    });
    $('#product-management').addEventListener('click', async event => {
      const button = event.target.closest('[data-product-deactivate]');
      if (!button || !window.confirm('¿Desactivar este producto? Se conservará su historial y dejará de publicarse.')) return;
      button.disabled = true;
      try {
        await deactivateManagedProduct(Number(button.dataset.productDeactivate));
        await refreshProducts();
        feedback('Producto desactivado; su historial se conserva.');
      } catch (error) { handleError(error); }
      finally { button.disabled = false; }
    });
    await refreshProducts();
  }
}
