SELECT current_database() AS database_name, current_setting('server_version') AS pg_version,
(SELECT COUNT(*)::int FROM users) AS users,
(SELECT COUNT(*)::int FROM events WHERE status='disetujui') AS published,
(SELECT COUNT(*)::int FROM events WHERE status='menunggu_moderasi') AS submitted,
(SELECT COUNT(*)::int FROM events) - 4241 AS drafts_created,
(SELECT COUNT(*)::int FROM registrations) - 4119 AS registrations_created,
(SELECT COUNT(*)::int FROM events WHERE reserved_seats>quota) AS over_quota,
(SELECT COUNT(*)::int FROM events e LEFT JOIN (SELECT event_id, COUNT(*) AS n FROM registrations WHERE status='aktif' GROUP BY event_id) r ON e.id=r.event_id WHERE e.reserved_seats<>COALESCE(r.n,0)) AS seat_mismatches,
(SELECT COUNT(*)::int FROM (SELECT event_id,user_id FROM registrations GROUP BY event_id,user_id HAVING COUNT(*)>1) d) AS duplicate_pairs;
