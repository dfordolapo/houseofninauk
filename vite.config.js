import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// Local Dev middleware for /api/ serverless functions (mirrors Vercel locally)
function localApiPlugin() {
  return {
    name: 'local-api-endpoints',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const apiRoutes = {
          '/api/create-payment-intent': './api/create-payment-intent.js',
          '/api/generate-stand-image': './api/generate-stand-image.js',
          '/api/detect-product-focus': './api/detect-product-focus.js',
          '/api/send-restock-email': './api/send-restock-email.js',
          '/api/send-order-email': './api/send-order-email.js',
          '/api/send-shipping-email': './api/send-shipping-email.js',
        };
        const matchedRoute = Object.keys(apiRoutes).find(route => req.url && req.url.startsWith(route));
        if (matchedRoute) {
          let rawBody = '';
          req.on('data', chunk => { rawBody += chunk; });
          req.on('end', async () => {
            try {
              req.body = rawBody ? JSON.parse(rawBody) : {};
              res.status = (code) => { res.statusCode = code; return res; };
              res.json = (data) => {
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify(data));
                return res;
              };
              const { default: handler } = await import(apiRoutes[matchedRoute]);
              await handler(req, res);
            } catch (err) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: err.message }));
            }
          });
          return;
        }
        next();
      });
    }
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  Object.assign(process.env, env);

  return {
    plugins: [react(), localApiPlugin()],
    server: {
      port: 3000,
      open: false,
      watch: {
        ignored: ['**/*.mp4', '**/*.webm', '**/*.mov']
      }
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom'],
            icons: ['lucide-react'],
            supabase: ['@supabase/supabase-js']
          }
        }
      }
    }
  };
});
