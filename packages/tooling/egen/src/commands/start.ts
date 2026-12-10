import { createRequire } from 'node:module';
import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { resolve } from 'node:path';
import { logInfo, logWarn, requireEnvPath, resolvePathEnv } from '../utils';

/* eslint-disable no-console */

export interface StartArgs {
  port: number;
  host: string;
  open: boolean;
  backend: string;
  addCookie: string;
}

export function runStart(args: StartArgs, signal?: AbortSignal) {
  const { backend, host, port, open, addCookie } = args;
  const app = express();
  const require = createRequire(import.meta.url);
  const source = resolve(require.resolve('@egen-civitas/esm-app-shell/package.json'), '..', 'dist');
  const index = resolve(source, 'index.html');
  // Chemins EGEN_* : jamais en dur — .env du consommateur puis process.env.
  const pathEnv = resolvePathEnv(process.cwd(), 'development');
  const spaPath = requireEnvPath(pathEnv, 'EGEN_SPA_PATH');
  const apiUrl = requireEnvPath(pathEnv, 'EGEN_API_URL');
  let apiPath = apiUrl;
  if (!apiPath.startsWith('/')) {
    try {
      apiPath = new URL(apiPath).pathname || '/';
    } catch {
      apiPath = `/${apiPath}`;
    }
  }
  const pageUrl = `http://${host}:${port}${spaPath}`;

  app.use(spaPath, express.static(source));
  if (apiPath !== spaPath) {
    app.use(
      apiPath,
      createProxyMiddleware({
        target: backend,
        changeOrigin: true,
        onProxyReq(proxyReq) {
          if (addCookie) {
            const origCookie = proxyReq.getHeader('cookie');
            const newCookie = `${origCookie};${addCookie}`;
            proxyReq.setHeader('cookie', newCookie);
          }
        },
      }),
    );
  }
  app.get('/*', (_, res) => res.sendFile(index));

  const server = app.listen(port, host, async () => {
    logInfo(`Listening at http://${host}:${port}`);
    logInfo(`SPA available at ${pageUrl}`);

    if (open) {
      const { default: openUrl } = await import('open');

      openUrl(pageUrl, { wait: false }).catch(() => {
        logWarn(
          `Unable to open "${pageUrl}" in browser. If you are running in a headless environment, please do not use the --open flag.`,
        );
      });
    }
  });

  signal?.addEventListener('abort', () => server.close());

  return new Promise<void>(() => {});
}
