// Lets Node's built-in type stripping run the workspace TypeScript sources directly (no build step, no extra
// dependency). The packages import each other's files with ".js" specifiers (TypeScript's bundler convention);
// this hook retries a missing relative ".js" import as ".ts". Usage: node --import <this file> script.ts
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      const relative = specifier.startsWith("./") || specifier.startsWith("../");
      if (relative && specifier.endsWith(".js") && error?.code === "ERR_MODULE_NOT_FOUND") {
        return nextResolve(`${specifier.slice(0, -3)}.ts`, context);
      }
      throw error;
    }
  },
});
