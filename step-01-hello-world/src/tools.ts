import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// One Zod schema per input and output: it gives the TypeScript type,
// the runtime check and the JSON Schema the model reads.

const GreetInput = z.object({
	name: z
		.string()
		.trim()
		.min(1)
		.max(100)
		.describe("The name of the person to greet, for example \"Fahad\"."),
});

const GreetOutput = z.object({
	greeting: z.string().describe("The greeting text."),
});

const GetTimeInput = z.object({
	timezone: z
		.string()
		.min(1)
		.max(64)
		.optional()
		.describe(
			"An IANA time zone name such as \"Asia/Karachi\" or \"Europe/London\". Leave it out to get the time in UTC.",
		),
});

const GetTimeOutput = z.object({
	timezone: z.string().describe("The IANA time zone the time is given in."),
	localTime: z.string().describe("The current date and time in that time zone, in a readable form."),
	iso: z.string().describe("The current moment as an ISO 8601 timestamp in UTC."),
});

// Throws a RangeError for a name the runtime does not know, such as "Asia/Lahore".
function formatInZone(now: Date, timezone: string): string {
	return new Intl.DateTimeFormat("en-GB", {
		timeZone: timezone,
		dateStyle: "full",
		timeStyle: "long",
	}).format(now);
}

export function registerTools(server: McpServer): void {
	server.registerTool(
		"greet",
		{
			title: "Greet a person",
			description:
				"Greets a person by name with a short, friendly message. Use it when the user asks you to greet, welcome or say hello to someone. It does not look anything up.",
			inputSchema: GreetInput,
			outputSchema: GreetOutput,
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		async ({ name }) => {
			const greeting = `Hello, ${name}! Welcome to Stockroom's first MCP server.`;
			return {
				content: [{ type: "text", text: greeting }],
				structuredContent: { greeting },
			};
		},
	);

	server.registerTool(
		"get_time",
		{
			title: "Get the current time",
			description:
				"Returns the current date and time, in a given IANA time zone or in UTC. Use it when the user asks what time or date it is, here or in a city or country; turn the place into an IANA time zone (Lahore and Karachi are \"Asia/Karachi\").",
			inputSchema: GetTimeInput,
			outputSchema: GetTimeOutput,
			annotations: { readOnlyHint: true, openWorldHint: false },
		},
		async ({ timezone }) => {
			const zone = timezone ?? "UTC";
			const now = new Date();
			let localTime: string;
			try {
				localTime = formatInZone(now, zone);
			} catch {
				// A clear, recoverable error: the model can retry with a valid name.
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: `"${zone}" is not a valid IANA time zone. Try a name like "Asia/Karachi", "Europe/London" or "America/New_York".`,
						},
					],
				};
			}
			const result = { timezone: zone, localTime, iso: now.toISOString() };
			return {
				content: [{ type: "text", text: `It is ${localTime} (${zone}).` }],
				structuredContent: result,
			};
		},
	);
}
