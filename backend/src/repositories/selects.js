export const EVENT_SELECT = `
  SELECT e.*, c.name AS category_name, o.name AS organization_name
  FROM events e
  JOIN categories c ON c.id = e.category_id
  JOIN organizations o ON o.id = e.organization_id`;

export const USER_SELECT = `
  SELECT u.*, o.name AS organization_name, o.status AS organization_status
  FROM users u
  LEFT JOIN organizations o ON o.id = u.organization_id`;
