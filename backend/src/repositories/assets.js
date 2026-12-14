import { query } from '../db.js';

export function savePoster(id, organizationId, type, data) {
  return query(
    `INSERT INTO posters (id, organization_id, content_type, data) VALUES ($1, $2, $3, $4)`,
    [id, organizationId, type, data],
  );
}

export function getPoster(id) {
  return query(`SELECT content_type, data FROM posters WHERE id = $1`, [id]);
}

export function findPosterOwner(posterId) {
  return query(`SELECT organization_id FROM posters WHERE id = $1`, [posterId]);
}
