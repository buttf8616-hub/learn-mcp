import { McpServer } from "@modelcontextprotocol/server";
import { registerTools } from "./tools.ts";

// The factory runs once per request and returns a brand-new server.
// Nothing here is shared between requests, so any copy of the Worker can answer any call.
export function createServer(): McpServer {
	const server = new McpServer({
		name: "learn-mcp-step-02",
		version: "1.0.0",
	});

	registerTools(server);

	return server;
}
