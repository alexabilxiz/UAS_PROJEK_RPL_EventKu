import { expect, test } from '@jest/globals';
import { readFileSync, readdirSync } from 'node:fs';
import { runWithPool } from '../src/db.js';
import { registerForEvent } from '../src/routes/registrations.js';

test('SQL aplikasi tetap di repository, terpisah dari rute, middleware dan logika domain', () => {
  for (const folder of ['routes', 'middleware', 'lib']) {
    const dir = new URL(`../src/${folder}/`, import.meta.url);
    for (const file of readdirSync(dir).filter(name => name.endsWith('.js'))) {
      const source = readFileSync(new URL(file, dir), 'utf8');
      const sql = /[`'"]\s*(?:SELECT\b|INSERT INTO\b|UPDATE\s+\w+\s+SET\b|DELETE FROM\b|WITH\s+\w+\s+AS\b)/i;
      expect(`${folder}/${file}\n${source}`).not.toMatch(sql);
      expect(source).not.toMatch(/import\s*\{[^}]*\b(?:query|getPool)\b[^}]*\}\s*from ['"]\.\.\/db\.js['"]/);
    }
  }
});

test('kegagalan notifikasi membatalkan reservasi dan pendaftaran pada koneksi yang sama', async () => {
  const operations = [];
  const client = {
    async query(sql) {
      operations.push(sql.trim().split(/\s+/)[0]);
      if (sql.includes('FROM events')) {
        return { rows: [{ id: 'event', status: 'disetujui', end_at: new Date('2099-01-01') }] };
      }
      if (sql.includes('FROM users')) throw new Error('Gagal membaca penerima');
      return { rows: [], rowCount: 1 };
    },
    release() { operations.push('release'); },
  };
  const pool = { connect: async () => client };
  await expect(runWithPool(pool, () => registerForEvent('event', { id: 'student' })))
    .rejects.toThrow('Gagal membaca penerima');
  expect(operations).toEqual(['BEGIN', 'SELECT', 'SELECT', 'UPDATE', 'INSERT', 'SELECT', 'ROLLBACK', 'release']);
});
