import { createMcpHandler } from "agents/mcp/server";
import { setNotifier } from "./notify.ts";
import { createServer } from "./server.ts";

// Created once, when the Worker starts. It holds no request data:
// for every request it calls createServer to build a fresh MCP server.
// It answers MCP over Streamable HTTP at /mcp and returns 404 for any other path.
const mcpHandler = createMcpHandler(createServer, { route: "/mcp" });

// Lets the tools announce "the notes list changed" to open subscription streams.
setNotifier(mcpHandler.notify);

export default {
	fetch(request, env, ctx) {
		return mcpHandler(request, env, ctx);
	},
} satisfies ExportedHandler;
