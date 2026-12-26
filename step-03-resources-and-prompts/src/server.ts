import { McpServer } from "@modelcontextprotocol/server";
import { registerPrompts } from "./prompts.ts";
import { registerResources } from "./resources.ts";
import { registerTools } from "./tools.ts";

// The factory runs once per request and returns a brand-new server.
// Nothing here is shared between requests, so any copy of the Worker can answer any call.
export function createServer(): McpServer {
	const server = new McpServer({
		name: "learn-mcp-step-03",
		version: "1.0.0",
	});

	registerTools(server); // tools: the model decides when to call them
	registerResources(server); // resources: the app or the user decides what to attach
	registerPrompts(server); // prompts: the user picks one, like a slash command

	return server;
}
