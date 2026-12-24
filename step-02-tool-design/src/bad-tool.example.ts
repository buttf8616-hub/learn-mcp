// A DELIBERATELY BAD design of delete_note, kept only for comparison
// (see DESIGN-COMPARISON.md). It is never registered on the server.
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

export function registerBadTool(server: McpServer): void {
	server.registerTool(
		"handle", // vague name: handle what?
		{
			// no title, no description, no annotations
			inputSchema: z.object({
				action: z.string(), // any string: "delete", "remove", "del", "read"…
				data: z.any(), // anything at all, no limits
			}),
		},
		async () => ({ content: [{ type: "text", text: "ok" }] }), // no ID, no structured result
	);
}
