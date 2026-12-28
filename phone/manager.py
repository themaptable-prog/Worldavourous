#!/usr/bin/env python3
"""Local app + independent manager. Only loopback listeners are allowed."""
import argparse, http.server as http, ipaddress, json, os, secrets, sys, threading, time, urllib.request, urllib.parse, subprocess, hashlib
from pathlib import Path
from functools import partial
ROOT=Path(__file__).resolve().parent
SETTINGS=ROOT.parent/'settings.json'
VERSION='2026.12.28.3'
TOKEN=secrets.token_urlsafe(32)
app=None
lock=threading.RLock()
def origin(extra=0):return 'http://'+ip+':'+str(port+extra)
def state(manager):return dict(product='Worldavourous',version=VERSION,platform='debian',manager=manager,port=port,running=app is not None)
class Local(http.SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT/'public'),**kw)
    def log_message(self,*args):pass
    def end_headers(self):
        self.send_header('X-Frame-Options','DENY')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Cache-Control','no-store')
        self.send_header('Referrer-Policy','no-referrer')
        super().end_headers()
    def list_directory(self,path):self.send_error(404)
    def send(self,body,kind='text/html; charset=utf-8',code=200):
        data=body.encode()
        self.send_response(code);self.send_header('Content-Type',kind)
        self.send_header('Content-Length',str(len(data)))
        if self.path=='/wv/status':
            self.send_header('Access-Control-Allow-Origin','*')
            self.send_header('Access-Control-Allow-Private-Network','true')
            self.send_header('Access-Control-Allow-Methods','OPTIONS, GET')
        self.end_headers()
        if self.command!='HEAD':self.wfile.write(data)
    def valid(self):return self.headers.get('Host')==origin(int(self.server.manager))[7:]
    def do_OPTIONS(self):
        if self.path=='/wv/status' and self.valid():return self.send('',code=204)
        self.send_error(403)
    def do_GET(self):
        if not self.valid():return self.send_error(403)
        manager=self.server.manager
        if self.path=='/wv/status':return self.send(json.dumps(state(manager)),'application/json')
        if not manager:return super().do_HEAD() if self.command=='HEAD' else super().do_GET()
        if self.path!='/':return self.send_error(404)
        self.send(f"""<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Worldavourous manager</title>
<style>body{{background:#101619;color:#efeade;font:17px/1.55 system-ui;margin:10vh auto;padding:20px;max-width:480px}}h1{{font:38px Georgia}}p{{color:#acbfbc}}a,button{{font:inherit;display:block;text-align:center;background:#eac78b;color:#172026;padding:12px;border:0;border-radius:8px;margin:12px 0;text-decoration:none;box-sizing:border-box;width:100%}}button{{cursor:pointer;background:#263438;color:#87dbca}}code{{color:#edce90}}</style>
<small>WORLDAVOUROUS / DEBIAN</small><h1>Server {'running' if app else 'stopped'}</h1><p>{origin()} · v{VERSION}</p>
{('<a href="'+origin()+'/?home">Open Worldavourous</a>') if app else ''}
<form method="post"><input type="hidden" name="csrf" value="{TOKEN}"><button name="act" value="{'stop' if app else 'start'}">{'Stop' if app else 'Start'} server</button><button name="act" value="restart">Restart server</button></form>
<p>The manager stays available here after you stop the app. Run <code>wv</code> in Termux to check for updates or change ports. Android may stop background processes.</p>""")
    do_HEAD=do_GET
    def do_POST(self):
        if not self.valid() or not self.server.manager or self.path!='/' or self.headers.get('Origin')!=origin(1):return self.send_error(403)
        size=self.headers.get('Content-Length','0')
        if not size.isdigit() or len(size)>4 or int(size)>512:return self.send_error(400)
        data=urllib.parse.parse_qs(self.rfile.read(int(size)).decode('ascii','replace'))
        if data.get('csrf')!=[TOKEN]:return self.send_error(403)
        try:control(data.get('act',[''])[0])
        except OSError:return self.send('The app port is busy. Run wv in Termux to change the address.',code=409)
        self.send_response(303);self.send_header('Location','/');self.end_headers()
class Server(http.ThreadingHTTPServer):
    daemon_threads=True
    allow_reuse_address=True
def control(action):
    global app
    with lock:
        if action in ('stop','restart','exit') and app:
            app.shutdown();app.server_close();app=None
        if action in ('start','restart') and not app:
            app=Server((ip,port),Local);app.manager=False
            threading.Thread(target=app.serve_forever,daemon=True).start()
        if action=='exit':threading.Thread(target=manager.shutdown,daemon=True).start()
def status():
    try:
        with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(origin(1)+'/wv/status',timeout=2) as r:
            d=json.load(r)
            if d.get('product')=='Worldavourous' and d.get('manager'):return d
    except Exception:pass
    return None
def request(action):
    # Terminal-only control uses a private file in the Debian home directory.
    token=(ROOT.parent/'manager.key').read_text()
    req=urllib.request.Request(origin(1)+'/',urllib.parse.urlencode(dict(csrf=token,act=action)).encode(),{'Origin':origin(1)})
    try:urllib.request.build_opener(urllib.request.ProxyHandler({})).open(req,timeout=4).close()
    except Exception:
        if action!='exit':raise
def configure():
    addr=input('Loopback IP [127.0.0.1] ').strip() or '127.0.0.1'
    p=int(input('App port [8799], manager uses the next port ').strip() or '8799')
    check(addr,p)
    if status():request('exit');time.sleep(1)
    settings.update(ip=addr,port=p);SETTINGS.write_text(json.dumps(settings))
    print('Saved. Run wv start to use the new address. Each address has separate browser storage.')
def check(addr,p):
    if not ipaddress.IPv4Address(addr).is_loopback or not 1024<=p<=65534:raise ValueError('Use 127.x.x.x and port 1024 to 65534')
def main(action):
    global manager
    d=status()
    if action=='menu':
        print('\nWorldavourous',VERSION,'·',origin(),'· Manager',origin(1))
        print('Status:',('running' if d['running'] else 'stopped') if d else 'manager offline')
        print('1  Start\n2  Stop app\n3  Restart\n4  Status\n5  IP and port\n6  Update\n7  Stop app and manager\n0  Cancel')
        action={'1':'start','2':'stop','3':'restart','4':'status','5':'configure','6':'update','7':'exit','0':'cancel'}.get(input('Choice [1] ').strip() or '1','cancel')
    if action=='cancel':return
    if action=='configure':return configure()
    if action=='update':
        src=settings.get('base','')
        if not src.startswith('https://'):sys.exit('Download the latest installer from the setup page and rerun it.')
        print('Update source:',src)
        if input('1  Check and apply a newer release from this source    2  Cancel [2] ')!='1':return
        subprocess.run(['bash',str(ROOT/'update.sh'),src,VERSION,str(ip),str(port)],check=True);return
    if d:
        if action in ('start','stop','restart','exit'):request(action)
        print('Manager:',origin(1),' App:',origin(),' Status:',status() or 'offline')
        return
    if action not in ('start','restart'):print('Manager offline. Run wv start.');return
    manager=Server((ip,port+1),Local);manager.manager=True
    with open(ROOT.parent/'manager.key','w') as f:os.chmod(f.name,0o600);f.write(TOKEN)
    control('start')
    print('Worldavourous:',origin()+'/?home',' Manager:',origin(1),' Keep this process open.',flush=True)
    try:manager.serve_forever()
    except KeyboardInterrupt:pass
    finally:control('stop');manager.server_close()
if __name__=='__main__':
    settings=json.loads(SETTINGS.read_text());ip=settings['ip'];port=int(settings['port']);check(ip,port)
    main(sys.argv[1] if len(sys.argv)>1 else 'menu')
