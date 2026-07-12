const http = require('node:http');
const { readFile } = require('node:fs');
const path = require('node:path');
const { exec } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');

const publicRoot = path.join(__dirname, '..', 'public');
const database = new DatabaseSync(':memory:');
const port = Number(process.env.PORT) || 3000;

database.exec('CREATE TABLE users (name TEXT)');

function handleCommandInjection(req, response) {
  if (!req.query.host) {
    response.writeHead(400).end('Missing host');
    return;
  }

  exec(`"${process.execPath}" -e "process.stdout.write(process.argv[1] || '')" ${req.query.host}`, (error, stdout) => {
    if (error) {
      response.writeHead(500).end('Command failed');
      return;
    }

    response.writeHead(200, { 'content-type': 'text/plain' }).end(stdout);
  });
}

function handlePathTraversal(req, response) {
  if (!req.query.file) {
    response.writeHead(400).end('Missing file');
    return;
  }

  readFile(path.join(publicRoot, req.query.file), (error, data) => {
    if (error) {
      response.writeHead(404).end('File not found');
      return;
    }

    response.writeHead(200, { 'content-type': 'text/plain' }).end(data);
  });
}

function handleSsrf(req, response) {
  if (!req.query.url) {
    response.writeHead(400).end('Missing url');
    return;
  }

  let outboundRequest;
  try {
    outboundRequest = http.request(req.query.url, (upstreamResponse) => {
      response.writeHead(upstreamResponse.statusCode || 502, {
        'content-type': upstreamResponse.headers['content-type'] || 'application/octet-stream'
      });
      upstreamResponse.pipe(response);
    });
  } catch (error) {
    response.writeHead(400).end('Invalid url');
    return;
  }

  outboundRequest.on('error', () => {
    response.writeHead(502).end('Request failed');
  });
  outboundRequest.end();
}

function handleCodeInjection(req, response) {
  if (req.query.code === undefined) {
    response.writeHead(400).end('Missing code');
    return;
  }

  try {
    const result = eval(req.query.code);
    response.writeHead(200, { 'content-type': 'text/plain' }).end(String(result));
  } catch (error) {
    response.writeHead(400).end('Evaluation failed');
  }
}

function handleSqlInjection(req, response) {
  if (req.query.name === undefined) {
    response.writeHead(400).end('Missing name');
    return;
  }

  try {
    database.exec("SELECT * FROM users WHERE name = '" + req.query.name + "'");
    response.writeHead(200, { 'content-type': 'text/plain' }).end('Query executed');
  } catch (error) {
    response.writeHead(400).end('Query failed');
  }
}

function handleReflectedXss(req, response) {
  if (req.query.name === undefined) {
    response.writeHead(400).end('Missing name');
    return;
  }

  response.statusCode = 200;
  response.setHeader('Content-Type', 'text/html');
  response.write('<h1>Hello ' + req.query.name + '</h1>');
  response.end();
}

function handleOpenRedirect(req, response) {
  if (!req.query.next) {
    response.writeHead(400).end('Missing next');
    return;
  }

  response.statusCode = 302;
  response.setHeader('Location', req.query.next);
  response.end();
}

function handlePrototypePollution(req, response) {
  if (!req.query.path || req.query.value === undefined) {
    response.writeHead(400).end('Missing path or value');
    return;
  }

  const target = {};
  const keys = req.query.path.split('.');
  let current = target;
  for (let index = 0; index < keys.length - 1; index += 1) {
    const key = keys[index];
    if (key === '__proto__') {
      current = current.__proto__;
    } else {
      current[key] = current[key] || {};
      current = current[key];
    }
  }
  current[keys[keys.length - 1]] = req.query.value;

  response.writeHead(200, { 'content-type': 'text/plain' }).end('Value set');
}

function handleRedos(req, response) {
  if (req.query.value === undefined) {
    response.writeHead(400).end('Missing value');
    return;
  }

  const matched = /^(a+)+$/.test(req.query.value);
  response.writeHead(200, { 'content-type': 'text/plain' }).end(String(matched));
}

function handleWeakRandomToken(req, response) {
  const token = Math.random().toString(36).slice(2);
  response.writeHead(200, { 'content-type': 'text/plain' }).end(token);
}

const routes = new Map([
  ['/command', handleCommandInjection],
  ['/file', handlePathTraversal],
  ['/proxy', handleSsrf],
  ['/eval', handleCodeInjection],
  ['/sql', handleSqlInjection],
  ['/xss', handleReflectedXss],
  ['/redirect', handleOpenRedirect],
  ['/prototype', handlePrototypePollution],
  ['/regex', handleRedos],
  ['/token', handleWeakRandomToken]
]);

const server = http.createServer((req, response) => {
  const requestUrl = new URL(req.url, 'http://127.0.0.1');
  req.query = Object.fromEntries(requestUrl.searchParams);

  const handler = routes.get(requestUrl.pathname);
  if (!handler) {
    response.writeHead(404).end('Not found');
    return;
  }

  handler(req, response);
});

server.listen(port, '127.0.0.1');
