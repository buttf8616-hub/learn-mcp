import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		// Each step deploys as its own Worker, so earlier steps stay live while they are graded.
		name: "learn-mcp-step-03",
		// Today's date in UTC (a local date ahead of UTC is rejected). No Node.js
		// compatibility flag is needed: it is on by default for dates from 2026-08-04.
		compatibilityDate: "2026-12-24",
		entrypoint,
		env: {
			// The notes live in Workers KV, not in the Worker's memory: memory is
			// lost when the isolate restarts and is not shared between copies.
			NOTES: bindings.kv({ id: "42a26a7d126a4a55b181a6fbf2864681" }),
		},
		// Workers Logs, so `npx cf` can show what the deployed server did.
		observability: {
			enabled: true,
			logs: { enabled: true },
		},
	},
});
