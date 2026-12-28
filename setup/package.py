"""Build all distribution files. Run python setup/package.py from the source tree."""
import base64, hashlib, io, os, pathlib, subprocess, tarfile, zipfile, sys
P=pathlib.Path
root=P(__file__).resolve().parent.parent
os.chdir(root)
out=(root/'dist');out.mkdir(exist_ok=True)
release='2026.12.29.1'
exe=out/'Worldavourous-Server-x64.exe'
subprocess.run(['go','build','-buildvcs=false','-trimpath','-ldflags=-s -w','-o',str(exe),'.'],check=True,env={**os.environ,'CGO_ENABLED':'0','GOOS':'windows','GOARCH':'amd64'})
files=[P(n) for n in ['README.md','CLOUDFLARE.md','LICENSE-nacl.txt','.gitignore','go.mod','server.go','server_test.go','worker.js','wrangler.json','package.json','package-lock.json','phone/bootstrap.sh','phone/manager.py','phone/update.sh','setup/local.mjs','setup/installer.ps1.in','setup/package.py','tests/release.test.js','tests/campaign.test.js','RELEASE.md']]
client=[P('public',n) for n in ['storage.js','desk.js','studio.js','atlas.js','session.js','studio.css','art/cover.png','index.html','_headers','setup.css','setup.js','install.js','vault.js','editor.js','world.js','live.js','start.js','manifest.webmanifest','favicon.ico','nacl-fast.min.js','style.css','sw.js']]+[P('public/art',n+'.webp') for n in ['Nightfall','Tideglass','Willowreach','Sunroad']]+[P('public/art/moon-%s.png'%n) for n in [64,180,192,512]]
def add(z,ps):
 for p in ps:z.write(p,p.name if p.parent==out else p.as_posix())
src=out/'Worldavourous-Source.zip'
with zipfile.ZipFile(src,'w',zipfile.ZIP_DEFLATED) as z:add(z,files+client)
def digest(x):return hashlib.sha256(x).hexdigest()
payload=io.BytesIO()
with tarfile.open(fileobj=payload,mode='w:gz') as t:
 for p in client+[P('phone/manager.py'),P('phone/update.sh')]:t.add(p,p.name if p.parent==P('phone') else p.as_posix())
phone=out/'install-phone.sh'
phone.write_bytes(P('phone/bootstrap.sh').read_text(encoding='utf-8').replace('PAYLOAD_HASH',digest(payload.getvalue())).encode()+base64.encodebytes(payload.getvalue()))
data=io.BytesIO()
with zipfile.ZipFile(data,'w',zipfile.ZIP_DEFLATED) as z:add(z,[src,exe,phone])
ps=out/'Install-Worldavourous.ps1'
ps.write_bytes(P('setup/installer.ps1.in').read_text(encoding='ascii').replace('ARCHIVE_SHA256',digest(data.getvalue())).replace('BUNDLE_DATA',base64.encodebytes(data.getvalue()).decode().strip()).encode('ascii'))
sums='# Worldavourous '+release+'\n'+''.join(digest(f.read_bytes())+'  '+f.name+'\n' for f in sorted([ps,src,phone,exe]))
(out/'SHA256SUMS.txt').write_bytes(sums.encode())
print(sums)
