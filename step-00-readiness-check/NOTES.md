# Step 00: Readiness check notes

## Tool versions (checked 2026-12-15, in WSL)

| Tool | Version | OK? |
| --- | --- | --- |
| node | v24.24.0 | Yes (needs 24.22.1 or later) |
| npm | 11.21.3 | Yes |
| git | 2.53.0 | Yes |
| npx cf | 1.1.0 | Yes |

Setup note: the repo lives in a OneDrive folder used from both Windows and WSL. WSL git showed 101 files as changed only because of line endings (CRLF vs LF), so `core.autocrlf` was set to `true` for this repo and the working tree is clean again.

## Checks

| Check | Passed? | What I read |
| --- | --- | --- |
| 1. Git and GitHub | Yes: the `step-00: readiness check` commit and the `step-00-done` tag are on my fork (done through Claude this time; from Step 01 I commit, tag and push in GitHub Desktop myself) | Nothing yet |
| 2. The terminal | Yes: all four tools print versions; the variable is gone in a new terminal because it lives only in the shell session that set it | Nothing yet |
| 3. Reading TypeScript | Yes: (1) `{ ok: false, message: "sku and a positive whole quantity are required" }`, because 2.5 fails `int()` before any fetch; (2) `fetch` returns a promise, `await` waits for the response; (3) `{ ok: false, message: "Stock service answered 404" }` | Nothing yet |
| 4. HTTP, JSON and APIs | Yes: `HTTP/2 200`, `content-type: application/json; charset=utf-8`, `"default_branch": "main"`; a missing repo gives `404` (checked) | Nothing yet |
| 5. SQL basics | Yes: one row, `Karachi Foods \| 500`; `WHERE` drops order 12 before grouping; `orders.customer_id` is a foreign key to the primary key `customers.id` | Nothing yet |
| 6. Keeping secrets safe | Yes: `.gitignore` lines 12 to 14 (`.dev.vars`, `.dev.vars.*`, `!.dev.vars.example`); locally from `.dev.vars`, in production from `cf workers secrets update NEON_URL`; a leaked key is rotated (revoked and replaced) first | Nothing yet |
| 7. Working with Claude in a Claude project | Yes: the build-mcp-server skill is available; a server Claude and ChatGPT reach over the internet is a remote MCP server over Streamable HTTP; Claude never commits or pushes | Nothing yet |

## Reflection

- **What I learned:** My tools are ready (Node 24.24.0, npm, git, cf 1.1.0), and secrets stay in `.dev.vars`, which git ignores, locally and in `cf workers secrets` once deployed. Claude writes the code, but I review, commit and push.
- **What was hard and how I got past it:** Git showed 101 changed files I never touched. They were only line-ending differences between Windows and WSL, and setting `core.autocrlf` to `true` for this repo fixed it.
- **What I will learn next on my own:** Read book lesson 15.1 on reading diffs and practise committing, tagging and pushing in GitHub Desktop myself, then start Step 01 and build my first remote MCP server on Cloudflare.
