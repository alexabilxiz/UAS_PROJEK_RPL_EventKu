import os,sys,shutil,tempfile,subprocess,secrets,socket,json,datetime,argparse
from pathlib import Path
parser=argparse.ArgumentParser()
parser.add_argument('output',type=Path)
parser.add_argument('--profile',choices=('steady','staged','catalog','dual','sessions'),default='steady')
parser.add_argument('--baseline',action='store_true',help='Test the pre-optimization catalog from commit 3c01ccd')
args=parser.parse_args()
if args.baseline and args.profile!='catalog':
    parser.error('--baseline requires --profile catalog')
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
    env['DATABASE_URL']=f"postgresql://eventku_test:{env['PGPASSWORD']}@127.0.0.1:{port}/tc22"
    env['EVENTKU_BENCH_DIR']=tmp
    env['PROFILE']=args.profile
    shutil.copy(HERE/('catalog.js' if args.profile=='catalog' else 'k6-api-submit.js'),t/'k6-api-submit.js')
    (t/'docs').mkdir()
    shutil.copy(ROOT/'docs/openapi.yaml',t/'docs')
    schema=ROOT/'backend/db/schema.sql'
    if args.baseline:
        import io,zipfile
        archive=subprocess.check_output(['git','archive','--format=zip','3c01ccd','backend/src','backend/db/schema.sql'],cwd=ROOT)
        with zipfile.ZipFile(io.BytesIO(archive)) as bundle:
            bundle.extractall(t)
        schema=t/'backend/db/schema.sql'
    else:
        shutil.copytree(ROOT/'backend/src',t/'backend/src')
    shutil.copy(ROOT/'backend/package.json',t/'backend')
    shutil.copy(HERE/'runner.mjs',t/'backend')
    modules=t/'backend/node_modules'
    if os.name=='nt':
        call('cmd','/c','mklink','/J',modules,ROOT/'backend/node_modules',stdout=subprocess.DEVNULL)
    else:
        modules.symlink_to(ROOT/'backend/node_modules',target_is_directory=True)
    call('initdb','-D',pg,'-U',env['PGUSER'],'--auth=scram-sha-256','--pwfile='+str(pw),'--locale=C','-E','UTF8',stdout=subprocess.DEVNULL)
    pw.unlink()
    call('pg_ctl','-D',pg,'-l',t/'pg.log','-o','-h 127.0.0.1 -p '+port,'-w','start',stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        call('createdb','tc22')
        call('psql','-Xq','-v','ON_ERROR_STOP=1','-d','tc22','-f',schema)
        now=lambda:datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=7))).isoformat(timespec='seconds')
        start=now()
        result=subprocess.run(['node','runner.mjs'],cwd=t/'backend',env=env)
        if (t/'k6-submit-summary.json').exists():
            metrics=json.loads((t/'k6-submit-summary.json').read_text())
            report=dict(version="3c01ccd" if args.baseline else "workspace",start=start,end=now(),profile=args.profile,scope='loopback, synthetic',events=4241,users=157 if args.profile=="sessions" else 82,registrations=4119,metrics=metrics, replicas=2 if args.profile in ("dual","sessions") else 1)
            args.output.write_text(json.dumps(report,indent=2)+'\n')
        else:
            raise RuntimeError('No k6 summary')
        result.check_returncode()
    finally:
        call('pg_ctl','-D',pg,'-m','fast','-w','stop')
        if os.name=='nt':modules.rmdir()
