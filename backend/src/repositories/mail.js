import { transaction } from '../db.js';

export async function deliverOne(after, now, send) {
  return transaction(async q => {
    const { rows: [item] } = await q(
      "SELECT o.id, o.to_email, o.title, o.type FROM email_outbox o JOIN users u ON u.id=o.user_id WHERE o.sent_at IS NULL AND o.created_at >= $1 AND o.created_at <= $2 AND u.status='active' AND u.email_enabled AND u.email=o.to_email ORDER BY o.created_at,o.id LIMIT 1 FOR UPDATE OF o SKIP LOCKED",
      [after, now],
    );
    if (!item) return false;
    await send(item);
    await q('UPDATE email_outbox SET sent_at=$2 WHERE id=$1', [item.id, now]);
    return true;
  });
}
