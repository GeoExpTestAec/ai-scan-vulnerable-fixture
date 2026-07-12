const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { exec } = require('node:child_process');

const publicRoot = path.join(__dirname, '..', 'public');
const port = Number(process.env.PORT) || 3000;

const server = http.createServer((req, res) => {
  const requestUrl = new URL(req.url, 'http://127.0.0.1');
  req.query = Object.fromEntries(requestUrl.searchParams);

  if (requestUrl.pathname === '/command') {
    if (!req.query.host) {
      res.writeHead(400).end('Missing host');
      return;
    }

    exec('host ' + req.query.host, (error, stdout, stderr) => {
      if (error) {
        res.writeHead(500).end(stderr || error.message);
        return;
      }

      res.writeHead(200, { 'content-type': 'text/plain' }).end(stdout);
    });
    return;
  }

  if (requestUrl.pathname === '/file') {
    if (!req.query.file) {
      res.writeHead(400).end('Missing file');
      return;
    }

    const filePath = path.join(publicRoot, req.query.file);
    fs.readFile(filePath, (error, data) => {
      if (error) {
        res.writeHead(404).end(error.message);
        return;
      }

      res.writeHead(200, { 'content-type': 'text/plain' }).end(data);
    });
    return;
  }

  if (requestUrl.pathname === '/proxy') {
    if (!req.query.url) {
      res.writeHead(400).end('Missing url');
      return;
    }

    let outboundRequest;
    try {
      outboundRequest = http.request(req.query.url, (upstreamResponse) => {
        res.writeHead(upstreamResponse.statusCode || 502, {
          'content-type': upstreamResponse.headers['content-type'] || 'application/octet-stream'
        });
        upstreamResponse.pipe(res);
      });
    } catch (error) {
      res.writeHead(400).end(error.message);
      return;
    }

    outboundRequest.on('error', (error) => {
      res.writeHead(502).end(error.message);
    });
    outboundRequest.end();
    return;
  }

  res.writeHead(404).end('Not found');
});

server.listen(port, '127.0.0.1');
