import { defineConfig, loadEnv } from 'vite';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Only these two serverless endpoints exist. The map also keeps the dev
// adapter from ever resolving arbitrary paths into the api/ folder.
const API_ROUTES = {
  '/api/notes': 'notes.js',
  '/api/monthly-story': 'monthly-story.js',
};

/**
 * Dev-only bridge: runs the real Vercel handlers in api/*.js inside the Vite
 * dev server, with a tiny req/res adapter for the bits Vercel injects
 * (req.query, res.status().json()). Auth, Sheets and story logic are unchanged.
 * apply:'serve' means this never runs in the production build or on Vercel.
 */
function localApiPlugin(env) {
  return {
    name: 'djournal-local-api',
    apply: 'serve',
    configureServer(server) {
      // The handlers read process.env; Vite only exposes VITE_ vars to the
      // browser, so mirror every loaded env var into the Node process here.
      for (const [key, value] of Object.entries(env)) {
        if (process.env[key] === undefined) process.env[key] = value;
      }

      server.middlewares.use(async (req, res, next) => {
        let pathname = '';
        try {
          const url = new URL(req.url, 'http://djournal.local');
          pathname = url.pathname.replace(/\/+$/, '') || '/';
          if (!Object.prototype.hasOwnProperty.call(API_ROUTES, pathname)) {
            return next();
          }

          req.query = Object.fromEntries(url.searchParams.entries());

          res.status = (code) => {
            res.statusCode = code;
            return res;
          };
          res.json = (payload) => {
            if (!res.getHeader('Content-Type')) {
              res.setHeader('Content-Type', 'application/json; charset=utf-8');
            }
            res.end(JSON.stringify(payload));
          };

          const handlerPath = path.resolve(process.cwd(), 'api', API_ROUTES[pathname]);
          const moduleUrl = pathToFileURL(handlerPath).href;
          const mod = await import(moduleUrl);
          await mod.default(req, res);
        } catch (error) {
          server.config.logger.error(
            `[local-api] ${pathname || req.url} failed: ${error?.stack || error}`
          );
          if (res.headersSent) {
            res.end();
            return;
          }
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({ error: `Local API error: ${error?.message || 'unknown'}` })
          );
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Prefix '' loads ALL vars (including non-VITE_ server vars) for process.env.
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [localApiPlugin(env)],
    server: {
      // Force IPv4 loopback: on some Windows/Node setups "localhost" binds
      // only to ::1, which makes http://127.0.0.1:5173 unreachable.
      host: '127.0.0.1',
      port: 5173,
    },
    build: {
      outDir: 'dist',
      target: 'es2020',
    },
  };
});
