import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2'};
http.createServer(async(req,res)=>{
  try{
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
    const url=new URL(req.url,'http://localhost:5500');
    // Preserve bookmarks created when Live Server served the parent directory.
    if(url.pathname==='/frontend'||url.pathname.startsWith('/frontend/')){
      const destination=url.pathname.slice('/frontend'.length)||'/';
      res.writeHead(302,{'Location':destination+url.search,'Cache-Control':'no-store'});res.end();return;
    }
    const name=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname),file=path.resolve(root,'.'+name);
    if(!file.startsWith(root+path.sep)||name.split('/').some(part=>part.startsWith('.'))||!types[path.extname(file)]){res.writeHead(404);res.end();return;}
    const content=await readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)],'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'});res.end(req.method==='HEAD'?undefined:content);
  }catch{res.writeHead(404);res.end('Recurso no encontrado');}
}).listen(5500,'127.0.0.1',()=>console.log('Urban Style: http://localhost:5500'));
