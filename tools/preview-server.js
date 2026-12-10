import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(fileURLToPath(new URL('../',import.meta.url)));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.json':'application/json'};
export const server=http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://127.0.0.1');const name=decodeURIComponent(url.pathname)==='/'?'/docs/preview.html':decodeURIComponent(url.pathname);
 const file=path.resolve(root,'.'+name);if(!file.startsWith(root+path.sep))throw Error('Forbidden');
 const data=await fs.readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
}catch{res.writeHead(404);res.end('Not found');}});
server.listen(8765,'127.0.0.1',()=>console.log('Podgląd: http://127.0.0.1:8765/docs/preview.html (dane przykładowe)'));
