import { module, test } from 'qunit';
import { setupRenderingTest } from 'frontend/tests/helpers';
import { render, click } from '@ember/test-helpers';
import UxPages from 'frontend/components/ui/ux-pages';

module('Integration | Component | ui/ux-pages', function (hooks) {
  setupRenderingTest(hooks);

  test('pagina listados del panel', async function (assert) {
    const pagination = { page: 1, totalPages: 3, total: 50 };
    let page = 0;
    const go = (n) => (page = n);
    await render(
      <template>
        <UxPages @pagination={{pagination}} @onPage={{go}} />
      </template>,
    );
    assert.dom('nav span').hasText('Página 1 de 3 · 50 registros');
    assert.dom('nav button:first-child').isDisabled();
    await click('nav button:last-child');
    assert.strictEqual(page, 2);
  });
});
