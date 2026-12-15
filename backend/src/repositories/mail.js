import { transaction, query } from '../db.js';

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

// New rows receive a timestamp only AFTER activation, excluding all demo mail.
export async function prepareGmail() {
  await transaction(async q => {
    const {rows} = await q("SELECT 1 FROM information_schema.columns WHERE table_schema=current_schema() AND table_name='email_outbox' AND column_name='smtp_ready_at'");
    if (rows.length) return;
    await q("SET LOCAL lock_timeout = '2s'");
    await q('ALTER TABLE email_outbox ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ, ADD COLUMN IF NOT EXISTS smtp_ready_at TIMESTAMPTZ');
    await q('ALTER TABLE email_outbox ALTER COLUMN smtp_ready_at SET DEFAULT now()');
  });
}

// Reserve atomically before SMTP. Ambiguous failures require manual inspection,
// since SMTP has no idempotency guarantee. Never replay an accepted message.
export async function claimGmail(now) {
  const {rows} = await query(
    "UPDATE email_outbox SET smtp_ready_at=$1::timestamptz + interval '15 minutes' WHERE id=(SELECT o.id FROM email_outbox o JOIN users u ON u.id=o.user_id WHERE o.sent_at IS NULL AND o.smtp_ready_at <= $1 AND o.created_at >= $2 AND u.status='active' AND u.role='mahasiswa' AND u.email_enabled AND u.email=o.to_email ORDER BY o.created_at,o.id LIMIT 1 FOR UPDATE OF o SKIP LOCKED) RETURNING id,to_email,title,type",
    [now, new Date(now.getTime() - 23 * 3600000)],
  );
  return rows[0];
}
export async function markGmailSent(id) {
  await query('UPDATE email_outbox SET sent_at=now() WHERE id=$1', [id]);
}

export async function beginGmailData(id) {
  await query('UPDATE email_outbox SET smtp_ready_at=NULL WHERE id=$1', [id]);
}
