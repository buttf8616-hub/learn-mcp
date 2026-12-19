# Step 01 notes: Hello World: A Minimal Remote MCP Server on Cloudflare

Live server: https://learn-mcp-step-01.buttf8616.workers.dev/mcp
Route: FDE Hackathon
Hours: in class 0 · at home 3 · total 3

## What I built and how to run it

A minimal remote MCP server for Stockroom on Cloudflare Workers, served over Streamable HTTP at `/mcp`, with two read-only tools:

- `greet`: takes a required `name` and returns a friendly greeting ("Hello, Fahad! Welcome to Stockroom's first MCP server.").
- `get_time`: takes an optional IANA `timezone` (for example `Asia/Karachi`) and returns the current time; without one it uses UTC, and an unknown zone returns a clear error the model can fix.

Files: `src/index.ts` creates the handler once with `createMcpHandler`; `src/server.ts` is the factory that builds a new `McpServer` for every request; `src/tools.ts` holds the two tools and their Zod schemas; `test/stateless.test.ts` holds the tests.

Commands, run inside `step-01-hello-world/`:

```bash
npm install          # install the pinned packages
npm run dev          # local server at http://localhost:5173/mcp (cf dev)
npm run typecheck    # cf workers types && tsc
npm test             # 5 tests in the Workers runtime, including 20 concurrent greet calls
npm run deploy       # cf deploy, to learn-mcp-step-01 on my Cloudflare account
```

To inspect it locally: `npx @modelcontextprotocol/inspector`, transport Streamable HTTP, URL `http://localhost:5173/mcp`.

Tested in Claude (custom connector, `claude.png`) and ChatGPT (custom MCP server in Plugins, `chatgpt.png`); `chatgpt-get-time.png` shows ChatGPT choosing `get_time` for a time question.

## My decisions

- `@modelcontextprotocol/server` is pinned to 2.4.0, not the newest 2.6.0, because `agents` 0.37.1 lists exactly 2.4.0 as its peer dependency.
- `cf init` scaffolded a `vite-plus` toolchain; I replaced it with plain Vite, Vitest and `tsc`, so the typecheck script is `cf workers types && tsc` as the step asks, and there are fewer dependencies.
- `compatibilityDate` is 2026-12-19, today's date in UTC, with no `nodejs_compat` flag.
- The tests send a `Host` header, because the handler rejects requests without one (protection against DNS rebinding); real clients always send it.
- The test timeout is 60 seconds, because the Workers runtime starts slowly on this OneDrive folder.
- My Cloudflare account's workers.dev subdomain is `buttf8616`, matching my GitHub name.
- The work-checker's `--live` call got Cloudflare "Error 1010: Access denied". That is Cloudflare's edge blocking the `Python-urllib` user agent, not my server: the same `tools/list` request from curl, Claude and ChatGPT gets 200.
- Screenshots are cropped to the chat area so no tabs, bookmarks or other chats show in my public fork.

## Practice

Practice: 1 D, 2 D, 3 A, 4 D, 5 A, 6 C, 7 B, 8 D, 9 D, 10 D, 11 D, 12 C, 13 A, 14 C, 15 D

## Reflection

- What I learned: I built and deployed my first MCP server and connected it to Claude and ChatGPT with one URL.
- What was hard, and how I got past it: Taking screenshots without a Windows key; Claude captured my screen instead.
- What I will learn next on my own: Read lesson 17.4 on stateless servers, since I missed 3 questions on it.
