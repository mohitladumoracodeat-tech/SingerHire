import assert from 'node:assert/strict';
import test from 'node:test';
import { getConfig } from '../src/config/env.js';

test('DB SSL is disabled by default and enabled only when explicitly requested', () => {
  const previousDbSsl = process.env.DB_SSL;

  try {
    delete process.env.DB_SSL;
    assert.equal(getConfig().db.ssl, false);

    process.env.DB_SSL = 'true';
    assert.equal(getConfig().db.ssl, true);

    process.env.DB_SSL = 'false';
    assert.equal(getConfig().db.ssl, false);
  } finally {
    if (previousDbSsl === undefined) delete process.env.DB_SSL;
    else process.env.DB_SSL = previousDbSsl;
  }
});
