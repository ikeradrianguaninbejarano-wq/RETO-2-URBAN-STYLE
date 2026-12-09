import { module, test } from 'qunit';
import {
  filterProducts,
  paginateProducts,
  validateProducts,
} from 'frontend/utils/catalog';

const products = [
  {
    id: 1,
    name: 'Camiseta Core',
    category: 'Camisetas',
    description: 'Algodón',
    price: 2000,
    variants: [{ size: 'M', color: 'Negro', stock: 2 }],
  },
  {
    id: 2,
    name: 'Sudadera Oversize',
    category: 'Sudaderas',
    description: 'Felpa',
    price: 5000,
    variants: [{ size: 'L', color: 'Hueso', stock: 0 }],
  },
  {
    id: 3,
    name: 'Cargo Street',
    category: 'Pantalones',
    description: 'Lona',
    price: 4500,
    variants: [{ size: 'M', color: 'Hueso', stock: 4 }],
  },
];

module('Unit | Utils | catalog (filtros)', function () {
  test('busca sin importar tildes ni mayúsculas', function (assert) {
    assert.deepEqual(
      filterProducts(products, { search: 'ALGODON' }).map((p) => p.id),
      [1],
    );
  });

  test('filtra por categoría, talla con stock, precio y favoritos', function (assert) {
    assert.deepEqual(
      filterProducts(products, { category: 'Sudaderas' }).map((p) => p.id),
      [2],
    );
    assert.deepEqual(
      filterProducts(products, { size: 'L' }).map((p) => p.id),
      [],
    );
    assert.deepEqual(
      filterProducts(products, { price: '4500' }).map((p) => p.id),
      [1, 3],
    );
    assert.deepEqual(
      filterProducts(products, { favorites: [3] }).map((p) => p.id),
      [3],
    );
  });

  test('ordena y pagina', function (assert) {
    assert.deepEqual(
      filterProducts(products, { sort: 'high' }).map((p) => p.id),
      [2, 3, 1],
    );
    const page = paginateProducts(products, 2, 2);
    assert.deepEqual(
      page.data.map((p) => p.id),
      [3],
    );
    assert.strictEqual(page.pagination.totalPages, 2);
  });

  test('rechaza productos inválidos de la API', function (assert) {
    assert.throws(
      () => validateProducts({ data: [{ id: 'x' }] }),
      /producto incorrecto/,
    );
  });
});
