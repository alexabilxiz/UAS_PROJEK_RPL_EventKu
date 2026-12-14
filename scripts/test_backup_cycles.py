"""Seven local EventKu dump/encrypt/restore checks. No production connection."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import socket
import subprocess
import tempfile
from datetime import datetime, timezone, timedelta

ROOT = Path(__file__).resolve().parents[1]
WIB = timezone(timedelta(hours=7))
SCHEMA = ROOT / 'backend/db/schema.sql'
WORKFLOW = ROOT / '.github/workflows/db-backup.yml'
env = {k:v for k,v in os.environ.items()
       if not k.upper().startswith('PG') and k.upper() != 'DATABASE_URL'}
env.update(PGHOST='127.0.0.1', PGUSER='eventku_test', PGDATABASE='postgres',
           PGPASSWORD=secrets.token_urlsafe(36), PGCONNECT_TIMEOUT='5', PGTZ='UTC')


def run(*args, data=b'', reject=False):
    result = subprocess.run(args, env=env, input=data, capture_output=True, timeout=90)
    if reject:
        if not result.returncode:
            raise RuntimeError('Expected rejection: ' + args[0])
    elif result.returncode:
        raise RuntimeError(args[0] + ': ' + result.stderr.decode(errors='replace')[-800:])
    return result.stdout


def sql(db, query):
    return run('psql', '-XqAt', '-v', 'ON_ERROR_STOP=1', '-d', db,
               data=query.encode()).decode().strip()


def snapshot(db):
    tables = sql(db, "SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY 1").splitlines()
    if len(tables) != 17 or not all(re.fullmatch('[a-z_]+', t) for t in tables):
        raise RuntimeError('Unexpected schema')
    rows = sql(db, ' UNION ALL '.join(
        f"""SELECT '{t}', count(*), coalesce(jsonb_agg(to_jsonb(x) ORDER BY to_jsonb(x)), '[]')
            FROM public."{t}" x""" for t in tables) + ' ORDER BY 1')
    fk = sql(db, """SELECT conrelid::regclass, conname, pg_get_constraintdef(oid), convalidated
                    FROM pg_constraint WHERE contype='f' ORDER BY 2,3""")
    if not fk or any(not line.endswith('|t') for line in fk.splitlines()):
        raise RuntimeError('Foreign key validation failed')
    return hashlib.sha256((rows + '\n' + fk).encode()).hexdigest(), len(fk.splitlines())


def exercise(key, folder, recipient):
    run('createdb', 'source_db')
    sql('source_db', SCHEMA.read_text(encoding='utf-8') + """
    INSERT INTO organizations(id,name,status) VALUES (gen_random_uuid(),'Simulasi','verified');
    INSERT INTO categories(id,name) VALUES (gen_random_uuid(),'Uji lokal');
    INSERT INTO events(id,organization_id,category_id,title,description,start_at,end_at,
                       location_or_link,poster_url,quota,status)
    SELECT gen_random_uuid(),o.id,c.id,'Demo','Data sintetis',now(),now()+interval '1 hour',
           'Lokal','https://example.invalid/poster',10,'disetujui' FROM organizations o,categories c;
    """)
    badkey = folder / 'other.key'
    run('age-keygen', '-o', badkey)
    records = []
    for i in range(1,8):
        sql('source_db', f"""
        BEGIN;
        INSERT INTO users(id,name,email,password_hash,role)
        VALUES (gen_random_uuid(),'Uji {i}','uji{i}@example.invalid','disabled','mahasiswa');
        INSERT INTO registrations(id,event_id,user_id)
        SELECT gen_random_uuid(),e.id,u.id FROM events e,users u WHERE u.email='uji{i}@example.invalid';
        UPDATE events SET reserved_seats=reserved_seats+1;
        COMMIT;
        """)
        expected = snapshot('source_db')
        dump = run('pg_dump','--no-owner','--no-privileges','--format=custom','source_db')
        cipher = run('age', '-r', recipient, data=dump)
        archive = folder / f'cycle-{i}.dump.age'
        archive.write_bytes(cipher)
        decrypt = ('age','-d','-i',key)
        run('age','-d','-i',badkey,data=cipher,reject=True)
        run(*decrypt,data=cipher[:-1]+bytes([cipher[-1]^1]),reject=True)
        restored = run(*decrypt,archive)
        if restored != dump or not restored.startswith(b'PGDMP'):
            raise RuntimeError('Dump mismatch')
        target = f'restored_{i}'
        run('createdb',target)
        run('pg_restore','--exit-on-error','--no-owner','--no-privileges','-d',target,data=restored)
        joined = sql(target, """SELECT count(*) FROM registrations r JOIN users u ON r.user_id=u.id
                             JOIN events e ON r.event_id=e.id WHERE e.reserved_seats=(SELECT count(*) FROM registrations)""")
        if snapshot(target) != expected or int(joined) != i:
            raise RuntimeError('Restored database mismatch')
        records.append(dict(cycle=i, time=datetime.now(WIB).isoformat(timespec='seconds'),
                            tables=17, foreign_keys=expected[1], registrations=i,
                            encrypted_bytes=len(cipher), sha256=hashlib.sha256(cipher).hexdigest(),
                            data_hash=expected[0], wrong_key_rejected=True, corruption_rejected=True,
                            restore='PASS'))
        print('PASS', i, expected[1], 'FK', len(cipher), 'bytes',flush=True)
    return records


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--identity', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    recipient = re.search(r'RECIPIENT: (age1[a-z0-9]{58})', WORKFLOW.read_text()).group(1)
    if run('age-keygen','-y',args.identity).decode().strip() != recipient:
        raise RuntimeError('Key does not match workflow')
    with tempfile.TemporaryDirectory(prefix='eventku_tc26_') as tmp:
        folder = Path(tmp)
        pg = folder / 'pg'
        password = folder / 'pgpass.txt'
        password.write_text(env['PGPASSWORD']+'\n',encoding='ascii')
        with socket.socket() as s:
            s.bind(('127.0.0.1',0))
            env['PGPORT'] = str(s.getsockname()[1])
        run('initdb','-D',pg,'-U',env['PGUSER'],'--auth=scram-sha-256',
            '--pwfile='+str(password),'--locale=C','-E','UTF8')
        password.unlink()
        # The background server must not inherit Python's output pipes on Windows.
        subprocess.run(['pg_ctl','-D',pg,'-l',folder/'pg.log','-o',
                        '-h 127.0.0.1 -p '+env['PGPORT'],'-w','start'],
                       env=env, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                       stderr=subprocess.DEVNULL, check=True)
        try:
            records = exercise(args.identity, folder, recipient)
        finally:
            run('pg_ctl','-D',pg,'-m','fast','-w','stop')
    report = dict(scope='Simulasi lokal dengan data sintetis dalam satu sesi. Syarat tiga hari produksi belum terpenuhi.',
                  postgres=run('pg_dump','--version').decode().strip(),
                  age=run('age','--version').decode().strip(), recipient=recipient,
                  schema_sha256=hashlib.sha256(SCHEMA.read_bytes()).hexdigest(), cycles=records)
    args.output.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')


if __name__ == '__main__':
    main()
