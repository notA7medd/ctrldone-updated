// Local preview for ctrldone. Works beside index.html, or inside scripts/ in the full package.
// Uses only Node built-ins. No npm installation, rebuild or public network listener.
import { createServer } from 'node:http';
import { createReadStream, existsSync, realpathSync } from 'node:fs';
import { stat, realpath } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const host = '127.0.0.1';
const types = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png',
  '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.avif':'image/avif',
  '.ico':'image/x-icon', '.woff2':'font/woff2', '.woff':'font/woff', '.mp4':'video/mp4',
  '.xml':'application/xml; charset=utf-8', '.webmanifest':'application/manifest+json',
  '.txt':'text/plain; charset=utf-8', '.json':'application/json'
};

function findSite() {
  const dirs = [here,join(here,'..'),process.cwd()];
  for (const dir of dirs) for (const base of [join(dir,'dist'),dir]) {
    if(existsSync(join(base,'index.html')) && existsSync(join(base,'_astro'))) return realpathSync(base);
  }
  throw Error('Build the site first with npm run build.');
}

export function createPreview(base=findSite()) {
  const root = realpathSync(base);
  return createServer(async (req,res)=>{
    const end = (status,body='') => { res.writeHead(status); res.end(body); };
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Robots-Tag','noindex');
    if(!/^(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(req.headers.host || '')) return end(403);
    if(req.method!=='GET' && req.method!=='HEAD')return end(405);
    let path;
    try { path = decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname); }
    catch { return end(400); }
    if(/[\x00-\x1f\\:]/.test(path) || path.split('/').some(p=>p.startsWith('.'))) return end(403);
    let status=200;
    let target = join(root,path);
    try {
      const info = await stat(target);
      if(info.isDirectory()) {
        if(!path.endsWith('/') && !path.startsWith('//')) {
          const u = new URL(req.url,'http://127.0.0.1');
          res.writeHead(302,{Location:u.pathname.replace(/^\/+/, '/')+'/'+u.search});return res.end();
        }
        target = join(target,'index.html');
      }
    } catch { target=join(root,'404.html');status=404; }
    try {
      const exact=await realpath(target);
      const ext=extname(exact).toLowerCase();
      if(!exact.startsWith(root+sep) || !Object.hasOwn(types,ext))return end(404);
      const {size}=await stat(exact);
      res.setHeader('Content-Type',types[ext]);
      res.setHeader('Accept-Ranges','bytes');
      let start=0,stop=size-1;
      const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'');
      if(status===200 && range && (range[1]||range[2])){
        if(range[1]) {
          start=Number(range[1]);
          if(range[2])stop=Math.min(stop,Number(range[2]));
        } else start=Math.max(0,size-Number(range[2]));
        if(start>stop){res.setHeader('Content-Range','bytes */'+size);return end(416);}
        status=206;
        res.setHeader('Content-Range','bytes '+start+'-'+stop+'/'+size);
      }
      res.writeHead(status,{'Content-Length':stop-start+1});
      if(req.method==='HEAD'||size===0)return res.end();
      const stream=createReadStream(exact,{start,end:stop});
      stream.on('error',()=>res.destroy());
      res.on('close',()=>stream.destroy());
      stream.pipe(res);
    } catch {end(404,'Page not found');}
  });
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const app=createPreview();
  let port=4173;
  app.on('error',e=>{
    if(e.code==='EADDRINUSE' && port<4183){port++;app.listen(port,host);return;}
    console.error(e.message);process.exitCode=1;
  });
  app.once('listening',()=>{
    const url='http://'+host+':'+port+'/';
    console.log('\n  ctrldone.  '+url+'\n  Keep this window open. Press Ctrl+C to stop.\n');
    if(process.platform==='win32' && !process.argv.includes('--no-open')){
      const browser=spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{stdio:'ignore',windowsHide:true});
      browser.on('error',()=>console.log('Open '+url+' in your browser.'));browser.unref();
    }
  });
  app.listen(port,host);
}
