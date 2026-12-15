import os,sys,shutil,tempfile,subprocess,secrets,socket,json,datetime,argparse
from pathlib import Path
parser=argparse.ArgumentParser()
parser.add_argument('output',type=Path)
args=parser.parse_args()
if args.output.exists():
    parser.error('Choose a new file for the results')
ROOT=Path(__file__).resolve().parents[2]
HERE=Path(__file__).resolve().parent
env={k:v for k,v in os.environ.items() if not k.upper().startswith(('PG','K6_','DATABASE_','JWT_','GH_','DOTENV_'))}
env.update(PGHOST='127.0.0.1',PGUSER='eventku_test',PGPASSWORD=secrets.token_urlsafe(32),DATABASE_SSL='false',RATE_LIMIT_ENABLED='false',NODE_ENV='test',DOTENV_CONFIG_PATH=os.devnull)
def call(*args,**kwargs):
    subprocess.run(args,check=True,env=env,**kwargs)
with tempfile.TemporaryDirectory(prefix='eventku22-') as tmp:
    t=Path(tmp)
    pg=t/'pg'
    pw=t/'secret'
    pw.write_text(env['PGPASSWORD']+'\n')
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0))
        port=env['PGPORT']=str(sock.getsockname()[1])
    env['DATABASE_URL']=f"postgresql://eventku_test:{env['PGPASSWORD']}@127.0.0.1:{port}/retest"
    env.update(JWT_SECRET=secrets.token_hex(48),BCRYPT_ROUNDS='4',UKWMS_EMAIL_DOMAINS='student.ukwms.ac.id')
    (t/'docs').mkdir()
    shutil.copy(ROOT/'docs/openapi.yaml',t/'docs')
    schema=ROOT/'backend/db/schema.sql'
    shutil.copytree(ROOT/'backend/src',t/'backend/src')
    shutil.copy(ROOT/'backend/package.json',t/'backend')
    shutil.copy(HERE/'retest-api.mjs',t/'backend/runner.mjs')
    modules=t/'backend/node_modules'
    if os.name=='nt':
        call('cmd','/c','mklink','/J',modules,ROOT/'backend/node_modules',stdout=subprocess.DEVNULL)
    else:
        modules.symlink_to(ROOT/'backend/node_modules',target_is_directory=True)
    call('initdb','-D',pg,'-U',env['PGUSER'],'--auth=scram-sha-256','--pwfile='+str(pw),'--locale=C','-E','UTF8',stdout=subprocess.DEVNULL)
    pw.unlink()
    call('pg_ctl','-D',pg,'-l',t/'pg.log','-o','-h 127.0.0.1 -p '+port,'-w','start',stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        call('createdb','retest')
        call('psql','-Xq','-v','ON_ERROR_STOP=1','-d','retest','-f',schema)
        call('node','runner.mjs',args.output.resolve(),cwd=t/'backend')
    finally:
        call('pg_ctl','-D',pg,'-m','fast','-w','stop')
        if os.name=='nt':modules.rmdir()
