import app from '../server/index.js';

export default function handler(req, res) {
  const requestUrl = req.url || '/';
  const requestPath = requestUrl.split('?')[0];

  if (!requestPath.startsWith('/api/')) {
    req.url = `/api${requestUrl.startsWith('/') ? requestUrl : `/${requestUrl}`}`;
  }

  return app(req, res);
}
