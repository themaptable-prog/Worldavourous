import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {extname} from 'node:path'
import {spawn} from 'node:child_process'
const port=8799,host='127.0.0.1',origin='http://'+host+':'+port
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png','.ico':'image/x-icon','.webp':'image/webp'}
const root=fileURLToPath(new URL('../public/',import.meta.url))
const server=createServer(async(req,res)=>{
 try{
  if(req.headers.host!==host+':'+port||req.method!=='GET')throw Error()
  const path=req.url.split('?')[0];const p=path==='/'?'index.html':path.slice(1)
  if(!/^(art\/)?[\w-]+(\.min)?\.[a-z]+$/.test(p)||!Object.hasOwn(types,extname(p)))throw Error()
  const data=await readFile(root+p)
  res.writeHead(200,{'Content-Type':types[extname(p)],'Cache-Control':'no-cache','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff'});res.end(data)
 }catch{res.writeHead(404);res.end('Unavailable')}
})
server.on('error',e=>{console.error('Local launch failed: '+e.code+'. Close any previous launcher using port 8799 and retry.');process.exitCode=1})
server.listen(port,host,()=>{console.log('Worldavourous is available at '+origin+'/. Keep this terminal open. Press Ctrl+C to stop.');if(process.platform==='win32'&&!process.argv.includes('--no-open'))spawn('explorer.exe',[origin+'/'],{detached:true,stdio:'ignore'}).unref()})
