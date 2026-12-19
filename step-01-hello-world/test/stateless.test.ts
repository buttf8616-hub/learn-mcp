import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

// Every MCP request names its protocol version, capabilities and client in _meta
// (the 2026-07-28 spec has no initialize handshake and no sessions).
const meta = {
	"io.modelcontextprotocol/protocolVersion": "2026-07-28",
	"io.modelcontextprotocol/clientCapabilities": {},
	"io.modelcontextprotocol/clientInfo": { name: "vitest", version: "1.0.0" },
};

function mcpRequest(id: number, method: string, params: Record<string, unknown>, name?: string): Request {
	const headers: Record<string, string> = {
		// Real clients always send Host; the handler rejects a request without one
		// (protection against DNS rebinding), so the test sends it too.
		host: "localhost",
		"content-type": "application/json",
		accept: "application/json, text/event-stream",
		"mcp-protocol-version": "2026-07-28",
		"mcp-method": method,
	};
	if (name) headers["mcp-name"] = name;
	return new Request("http://localhost/mcp", {
		method: "POST",
		headers,
		body: JSON.stringify({ jsonrpc: "2.0", id, method, params: { ...params, _meta: meta } }),
	});
}

type ToolResult = {
	id: number;
	result: { content: { type: string; text: string }[]; structuredContent?: Record<string, unknown>; isError?: boolean };
};

async function send(request: Request): Promise<ToolResult> {
	const response = await exports.default.fetch(request);
	expect(response.status).toBe(200);
	return (await response.json()) as ToolResult;
}

describe("learn-mcp-step-01", () => {
	it("lists greet and get_time", async () => {
		const body = (await (await exports.default.fetch(mcpRequest(1, "tools/list", {}))).json()) as {
			result: { tools: { name: string }[] };
		};
		expect(body.result.tools.map((tool) => tool.name).sort()).toEqual(["get_time", "greet"]);
	});

	it("keeps no state: 20 concurrent greet calls each get their own name back", async () => {
		const names = Array.from({ length: 20 }, (_, i) => `Person ${i + 1}`);
		const replies = await Promise.all(
			names.map((name, i) => send(mcpRequest(i + 1, "tools/call", { name: "greet", arguments: { name } }, "greet"))),
		);
		replies.forEach((reply, i) => {
			const name = names[i]!;
			expect(reply.id).toBe(i + 1);
			expect(reply.result.structuredContent).toEqual({
				greeting: `Hello, ${name}! Welcome to Stockroom's first MCP server.`,
			});
			// No other person's name leaked into this reply.
			for (const other of names) {
				if (other !== name) expect(reply.result.content[0]!.text).not.toContain(`${other}!`);
			}
		});
	});

	it("returns the time in the requested time zone", async () => {
		const reply = await send(
			mcpRequest(1, "tools/call", { name: "get_time", arguments: { timezone: "Asia/Karachi" } }, "get_time"),
		);
		expect(reply.result.isError).toBeUndefined();
		expect(reply.result.structuredContent?.timezone).toBe("Asia/Karachi");
	});

	it("returns a recoverable error for an unknown time zone", async () => {
		const reply = await send(
			mcpRequest(1, "tools/call", { name: "get_time", arguments: { timezone: "Mars/Base" } }, "get_time"),
		);
		expect(reply.result.isError).toBe(true);
		expect(reply.result.content[0]!.text).toContain("not a valid IANA time zone");
	});

	it("answers 404 outside /mcp", async () => {
		const response = await exports.default.fetch("http://localhost/");
		expect(response.status).toBe(404);
	});
});
