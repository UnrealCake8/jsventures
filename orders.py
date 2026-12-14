"""Local operator CLI and WSGI app. Serve behind HTTPS with a persistent private database."""
import datetime, hashlib, json, os, secrets, sqlite3, sys
from pathlib import Path
from urllib.parse import urlparse

def connect():
    db = Path(os.environ.get('JSV_DB', str(Path.home()/'.jsv-orders.sqlite3'))).resolve()
    if Path(__file__).resolve().parent in db.parents:
        raise ValueError('Keep the database outside the web root')
    if not db.exists():
        db.touch(mode=0o600,exist_ok=True)
    c = sqlite3.connect(db)
    c.execute('CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, body TEXT)')
    return c

def key(code):
    return hashlib.sha256(code.encode()).hexdigest()

def update(ref, action, value='', customer=False):
    with connect() as c:
        c.execute('BEGIN IMMEDIATE')
        row = c.execute('SELECT body FROM orders WHERE id=?',(ref,)).fetchone()
        if not row:
            raise KeyError
        o = json.loads(row[0])
        if not action:
            return o
        if action in ('approve','revise') and o['status']=='Ready for review':
            event = 'Approved' if action=='approve' else 'Changes requested'
        elif customer:
            raise ValueError
        elif action=='paid' and value in ('deposit','balance'):
            if value=='deposit' and o['status']=='Awaiting deposit':
                o['paid']=round(o['total']/4,2)
                event='Deposit received · AED %.2f'%o['paid']
            elif value=='balance' and o['status']=='Approved':
                event='Balance received · AED %.2f'%(o['total']-o['paid'])
                o['paid']=o['total']
            else:
                raise ValueError
        elif action in ('draft','deliver') and urlparse(value).scheme=='https' and urlparse(value).hostname:
            if action=='draft' and 0<o['paid']<o['total'] and o['status']!='Approved':
                event='Ready for review'
            elif action=='deliver' and o['paid']==o['total']:
                event='Delivered'
            else:
                raise ValueError
            o['url']=value
        else:
            raise ValueError
        o['status']=event
        o['history'].append(str(datetime.date.today())+' · '+event)
        c.execute('UPDATE orders SET body=? WHERE id=?',(json.dumps(o),ref))
        return o

def application(env,start):
    status='400 Bad Request'
    data={}
    try:
        if (env['PATH_INFO']=='/api/order' and env['REQUEST_METHOD']=='POST'
                and env.get('CONTENT_TYPE')=='application/json' and 0<int(env['CONTENT_LENGTH'])<=512):
            payload=json.loads(env['wsgi.input'].read(int(env['CONTENT_LENGTH'])))
            if isinstance(payload,dict) and isinstance(payload.get('code'),str):
                data=update(key(payload['code']),payload.get('decision',''),customer=True)
                status='200 OK'
    except KeyError:
        status='404 Not Found'
    except (ValueError,TypeError):
        pass
    start(status,[('Content-Type','application/json'),('Cache-Control','no-store')])
    return [json.dumps(data).encode()]

if __name__=='__main__':
    if sys.argv[1]=='serve':
        from wsgiref.simple_server import make_server
        make_server('127.0.0.1',8098,application).serve_forever()
    elif sys.argv[1]=='new':
        code=secrets.token_urlsafe(32)
        amount=int(sys.argv[3])
        assert amount>0
        o=dict(name=sys.argv[2],total=amount,paid=0,status='Awaiting deposit',history=['Order confirmed'],url='')
        with connect() as c:
            c.execute('INSERT INTO orders VALUES (?,?)',(key(code),json.dumps(o)))
        print('Operator ID',key(code),'Private customer code',code)
    else:
        print(update(*sys.argv[1:]))
