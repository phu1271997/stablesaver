import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    nodePolyfills({
      include: ['buffer'],
      globals: {
        Buffer: true,
      },
    }),
    {
      name: 'dynamic-tonconnect-manifest',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === '/tonconnect-manifest.json') {
            const host = req.headers.host || 'localhost:5173';
            const protocol = req.headers['x-forwarded-proto'] || 'http';
            const origin = `${protocol}://${host}`;
            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.end(JSON.stringify({
              url: origin,
              name: "StableSaver",
              iconUrl: `${origin}/favicon.svg`
            }));
            return;
          }
          next();
        });
      }
    }
  ],
})

