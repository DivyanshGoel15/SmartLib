const path = require('path');
const http = require('http');
const { PassThrough } = require('stream');

const backendRoot = path.resolve(__dirname, '../../backend');

function requireBackendModule(moduleName) {
  const resolved = require.resolve(moduleName, { paths: [backendRoot] });
  return require(resolved);
}

/**
 * Dispatches an HTTP request directly through an Express app instance in-memory,
 * exercising full middleware (CORS, JSON body parsing, requireDB, auth, routes, errorHandler)
 * without binding a TCP socket.
 */
function injectRequest(app, { method = 'GET', url = '/', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const socket = new PassThrough();
    const req = new http.IncomingMessage(socket);
    req.method = method.toUpperCase();
    req.url = url;
    req.headers = {};

    for (const [key, value] of Object.entries(headers)) {
      req.headers[key.toLowerCase()] = value;
    }

    let rawBody = null;
    if (body !== undefined) {
      rawBody = typeof body === 'string' ? body : JSON.stringify(body);
      if (!req.headers['content-type']) {
        req.headers['content-type'] = 'application/json';
      }
      req.headers['content-length'] = String(Buffer.byteLength(rawBody));
    }

    const res = new http.ServerResponse(req);
    const chunks = [];
    res.assignSocket(socket);

    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = function (chunk, encoding, cb) {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      }
      return origWrite(chunk, encoding, cb);
    };

    res.end = function (chunk, encoding, cb) {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      }
      const text = Buffer.concat(chunks).toString('utf8');
      let json = null;
      if (text) {
        try {
          json = JSON.parse(text);
        } catch {
          json = null;
        }
      }
      const responseHeaders = res.getHeaders();
      const result = {
        status: res.statusCode,
        headers: responseHeaders,
        text,
        json
      };
      origEnd(chunk, encoding, cb);
      resolve(result);
    };

    res.on('error', reject);

    app(req, res, err => {
      if (err) reject(err);
    });

    if (rawBody !== null) {
      req.push(rawBody);
    }
    req.push(null);
  });
}

module.exports = {
  requireBackendModule,
  injectRequest
};
