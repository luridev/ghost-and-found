import { registerHooks } from 'node:module';

// Node runs the same erasable TypeScript as the app, using Vite's source alias.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('@/')) {
      return next(new URL(`../../src/${specifier.slice(2)}.ts`, import.meta.url).href, context);
    }
    return next(specifier, context);
  },
});
