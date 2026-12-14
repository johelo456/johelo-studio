import { bindings, defineConfig } from "@cloudflare/config/public";

export default defineConfig({
  worker: {
    name: "johelo-studio",
    compatibilityDate: "2026-12-14",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "@astrojs/cloudflare/entrypoints/server",
    domains: ["johelostudio.com", "www.johelostudio.com"],
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    env: {
      DB: bindings.d1({
        id: "01c63308-6468-4590-813b-bfcf6a8090c6",
        name: "johelo-studio-db",
      }),
      SESSION: bindings.kv({
        id: "37d321ed5b86483792d162868751a354",
      }),
      ADMIN_PASSWORD: bindings.secret(),
      SESSION_SECRET: bindings.secret(),
    },
  },
});
