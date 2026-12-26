const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const clients = new Set();
const index = path.join(__dirname, 'index.html');
const reload = '<script>new EventSource("/live").onmessage=()=>location.reload()</script>';
const types = {'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.gif':'image/gif','.mp4':'video/mp4','.webm':'video/webm','.mov':'video/quicktime','.mp3':'audio/mpeg'};
fs.watch(__dirname, (event, name) => {
  if (name === 'index.html') for (const client of clients) client.write('data: reload\n\n');
});
http.createServer((req, res) => {
  const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  if (name === '/live') {
    res.writeHead(200, {'Content-Type':'text/event-stream','Cache-Control':'no-cache',Connection:'keep-alive'});
    res.write(': connected\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }
  if (name === '/' || name === '/index.html') {
    fs.readFile(index, 'utf8', (err, html) => {
      if (err) { res.writeHead(500); res.end('Unable to read page'); return; }
      res.writeHead(200, {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
      res.end(html.includes('</body>') ? html.replace('</body>', reload + '</body>') : html + reload);
    });
    return;
  }
  const file = path.join(__dirname, path.basename(name));
  const type = types[path.extname(file).toLowerCase()];
  if (!type) { res.writeHead(404); res.end(); return; }
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) { res.writeHead(404); res.end(); return; }
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
    if (range) {
      const start = Number(range[1]), end = Math.min(range[2] ? Number(range[2]) : stat.size - 1, stat.size - 1);
      if (start > end || start >= stat.size) { res.writeHead(416, {'Content-Range':'bytes */'+stat.size}); res.end(); return; }
      res.writeHead(206, {'Content-Type':type,'Content-Range':'bytes '+start+'-'+end+'/'+stat.size,'Content-Length':end-start+1,'Accept-Ranges':'bytes'});
      fs.createReadStream(file, {start,end}).pipe(res);
    } else {
      res.writeHead(200, {'Content-Type':type,'Content-Length':stat.size,'Accept-Ranges':'bytes'});
      fs.createReadStream(file).pipe(res);
    }
  });
}).listen(5187, '127.0.0.1', () => console.log('Live preview: http://127.0.0.1:5187'));


