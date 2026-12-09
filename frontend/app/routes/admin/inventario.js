import AdminModuleRoute from 'frontend/routes/admin/module';
import { variants, variant } from 'frontend/utils/experience';
import { inventory } from 'frontend/utils/business';

// Inventario y kardex: existencias por talla y color, lotes, ajustes y reposición.
export default class AdminInventarioRoute extends AdminModuleRoute {
  moduleId = 'inventario';

  async model(params) {
    if (/^\d+$/.test(String(params.id ?? ''))) {
      const id = Number(params.id);
      const found = await variants({ q: params.q || '', page: 1, limit: 100 });
      const current =
        found.data.find((v) => v.id === id) || (await variant(id));
      const [lots, kardex] = await Promise.all([
        inventory({ view: 'lotes', variantId: id, page: 1, limit: 100 }),
        inventory({ view: 'kardex', variantId: id, page: 1, limit: 25 }),
      ]);
      return { kind: 'detail', variant: current, lots, kardex };
    }
    return { kind: 'list', result: await variants(this.listQuery(params)) };
  }
}
