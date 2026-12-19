import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// Runs the tests inside the Workers runtime, using the settings in cloudflare.config.ts.
export default defineConfig({
	plugins: [cloudflareTest({ config: true })],
	// The first request loads the Workers runtime, which can take a while on a slow disk.
	test: { testTimeout: 60_000 },
});
