import { module, test } from 'qunit';
import { setupRenderingTest } from 'frontend/tests/helpers';
import { render, select } from '@ember/test-helpers';
import VariantSelector from 'frontend/components/tienda/variant-selector';

const product = {
  id: 4,
  variants: [
    { size: 'M', color: 'Negro', stock: 2 },
    { size: 'M', color: 'Hueso', stock: 0 },
  ],
};

module('Integration | Component | tienda/variant-selector', function (hooks) {
  setupRenderingTest(hooks);

  test('muestra colores de la talla y su disponibilidad', async function (assert) {
    let chosen;
    const onChange = (v) => (chosen = v);
    await render(
      <template>
        <VariantSelector
          @product={{product}}
          @prefix="t"
          @onChange={{onChange}}
        />
      </template>,
    );
    assert.dom('#t-color').isDisabled();
    await select('#t-size', 'M');
    assert.dom('#t-color option').exists({ count: 3 });
    await select('#t-color', '1');
    assert
      .dom('[data-variant-stock]')
      .hasText('Esta combinación está sin stock. Prueba otro color o talla.');
    await select('#t-color', '0');
    assert.strictEqual(chosen.color, 'Negro');
    assert.dom('[data-variant-stock]').includesText('2 prendas');
  });
});
