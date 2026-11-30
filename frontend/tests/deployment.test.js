import test from 'node:test';
import assert from 'node:assert/strict';
import { apiBaseFor } from '../models/config.js';
test('La API local y la publicada tienen configuración separada sin credenciales',()=>{
  assert.equal(apiBaseFor('localhost'),'http://localhost:5050/api/v1');
  assert.equal(apiBaseFor('127.0.0.1'),'http://localhost:5050/api/v1');
  assert.equal(apiBaseFor('usuario.github.io'),'');
  assert.equal(apiBaseFor('usuario.github.io','https://urban.example/api/v1'),'https://urban.example/api/v1');
  for(const url of ['http://urban.example/api/v1','https://localhost/api/v1','https://user:password@urban.example/api/v1','https://urban.example/api/v1?token=privado']) assert.throws(()=>apiBaseFor('usuario.github.io',url));
});
