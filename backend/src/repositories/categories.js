import { query } from '../db.js';

export function listActive() {
  return query(`SELECT id, name FROM categories WHERE is_active = TRUE ORDER BY name ASC`);
}

export function findById(id) {
  return query(`SELECT id, is_active FROM categories WHERE id = $1`, [id]);
}
