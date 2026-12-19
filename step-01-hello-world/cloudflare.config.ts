import { defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		// Each step deploys as its own Worker, so earlier steps stay live while they are graded.
		name: "learn-mcp-step-01",
		// Today's date in UTC (a local date ahead of UTC is rejected). No Node.js
		// compatibility flag is needed: it is on by default for dates from 2026-08-04.
		compatibilityDate: "2026-12-19",
		entrypoint,
		// Workers Logs, so `npx cf` can show what the deployed server did.
		observability: {
			enabled: true,
			logs: { enabled: true },
		},
	},
});
