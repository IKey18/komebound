// Runs the main() of a TypeScript file through the Vite that comes with Vitest, so that the
// command-line tools need no TypeScript runner of their own.
import { createViteServer } from 'vitest/node';

export async function run(entry) {
  const vite = await createViteServer({
    configFile: false,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  try {
    const { main } = await vite.ssrLoadModule(entry);
    await main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    await vite.close();
  }
}
