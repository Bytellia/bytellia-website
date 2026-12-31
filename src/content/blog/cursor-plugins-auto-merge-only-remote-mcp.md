---
title: "Cursor's plugin marketplace can merge itself. Only if the plugin runs nothing on your machine"
description: "cursor/plugins topped GitHub Trending on 31 December 2026 with 607 listed plugins, 574 of them integrations. Reading its validator and auto-merge script shows the trust model: a new third-party plugin merges without a human only when it is a fixed HTTPS MCP URL with no skills, hooks, rules, commands, agents, or local command."
pubDate: 2026-12-31
author: "Abdul Rasheed Talal"
tags: ["cursor", "mcp", "ai-agents", "open-source", "code-review"]
---

The most-starred repository on GitHub Trending today is not a model or a framework. It is a catalogue. `cursor/plugins`, described as the "Cursor plugin specification and official plugins", gained 2,574 stars today according to trending trackers, and sat at 33,149 stars when checked this morning. Its README table lists 607 plugins. Of those, 574 are filed under Integrations.

That ratio is the story. This is mostly a directory of connections: Gmail, GitHub, Salesforce, Playwright, and hundreds of SaaS tools behind them. The interesting engineering is how Cursor decides which submissions a person must look at, and which a script may merge alone.

## A plugin is a folder, and usually a URL

Each plugin is a standalone directory with a manifest at `.cursor-plugin/plugin.json`. A root `.cursor-plugin/marketplace.json` lists every plugin, and the README table repeats the list for humans. Inside a plugin folder there may be `skills/` (agent instructions in `SKILL.md` files), `rules/` (`.mdc` files), an `mcp.json` defining Model Context Protocol servers, a README, a changelog, and a licence.

The GitHub plugin shows the common shape. Its manifest declares a name, version, category, keywords, and one required variable: a personal access token the user supplies. Its `mcp.json` is eleven lines. It points at a fixed HTTPS address, `https://api.githubcopilot.com/mcp/`, and sends the user's token as a bearer header. No code ships. The plugin is, in effect, a labelled pointer to somebody else's server, plus a prompt for the credential that server needs.

Contrast Playwright. Its `mcp.json` runs a local command, `npx -y @playwright/mcp@latest`, downloading and executing a package on the user's machine at whatever version is latest that day. Both are called plugins. The risk is not in the same category, and the review machinery treats them accordingly.

![Flow diagram of the cursor/plugins auto-merge gate. A new third-party plugin pull request passes three checks: the diff check allows only one new third_party folder plus one marketplace entry and one README row, with no skills, rules, hooks, commands, agents, executable files, or local MCP command, and every MCP server a fixed HTTPS URL; the Validate plugins workflow must pass; and a trusted review bot must post a green plugin-review/tests status after connecting to the MCP server, listing its tools, and making a read-only call. Anything else waits for a human reviewer. The catalogue lists 607 plugins, 574 of them integrations. Source: cursor/plugins README and scripts/check-new-plugin-pr.mjs, checked 31 December 2026](/blog/cursor-plugins-auto-merge-only-remote-mcp.svg)

## The auto-merge gate, read closely

New third-party plugins can merge without a human reviewer. The README states the conditions plainly, and `scripts/check-new-plugin-pr.mjs` enforces them by reading git objects only. A comment at the top of that script is worth quoting in spirit: it never checks out or runs anything from the pull request head, so it is safe to run in a privileged workflow.

The diff check is strict in ways that are easy to miss:

- The pull request may only add files inside one new `third_party/<name>/` folder, add exactly one entry to `marketplace.json`, and add exactly one README row whose description matches the marketplace entry. Editing, removing, or reordering anything existing disqualifies it. Even reformatting is caught: deleting more than one line of `marketplace.json` fails, because appending an entry should only turn a closing brace into a brace plus comma.
- The new folder may contain only the manifest, `mcp.json`, README, changelog, licence, and images in `assets/`. Every file must be a regular, non-executable file, which also excludes symlinks.
- The manifest may not declare `hooks`, `commands`, `agents`, `skills`, or `rules`, and those folders may not exist. The script's own comment gives the reason: hooks run shell commands on the user's machine, and the rest are instructions the agent follows. Instructions are code for an agent, so a person reviews them.
- Every MCP server must be a fixed `https://` URL. A `command` key anywhere in the server config sends the pull request to a human. That is the Playwright case above.
- Paths in the manifest may not escape the plugin folder. Absolute paths and `..` segments fail.

Two more gates sit outside the diff. The Validate plugins workflow must pass; its script checks both marketplaces against JSON schemas with Ajv, confirms each plugin directory and manifest exist, that marketplace names match manifest names, and that version numbers agree across the Cursor, Claude, and root `plugin.json` manifests when more than one is present. Then a review bot must post a green `plugin-review/tests` commit status, from an account listed in a repository variable, after connecting to the plugin's MCP server, listing its tools, and making a read-only call. The status is bound to one commit, so a new push needs a new test. The README also notes that until that variable is set, nothing merges automatically at all.

## What this design gets right, and where it stops

The core decision is sound: separate the pointer from the payload. A fixed HTTPS endpoint with no local execution and no agent instructions is a small, checkable claim a bot can verify. Reviewing 574 integrations by hand would bottleneck the catalogue or become rubber-stamping. Reserving humans for hooks, skills, and local commands spends attention where the danger is.

The limits are just as clear, and the repository does not hide them. The bot proves the server responded on review day. It cannot prove what the server does next month, what it logs, or whether its tool descriptions later change to steer an agent somewhere the user did not intend. Tool descriptions are instructions too, delivered at runtime by the very party being listed, and no diff check sees them. The credential question also sits outside the gate: the GitHub plugin asks for a token with whatever scopes the user grants, and the manifest text, not the validator, is what nudges them toward restraint.

A quieter signal sits in the validator: it checks a `.claude-plugin/marketplace.json` alongside Cursor's own and reconciles versions across three manifest locations. Plugin formats are converging across agent tools, and this repository already pays that compatibility tax in CI. Teams publishing agent tooling should expect multiple manifests, kept in lockstep, because one major catalogue now fails the build when they drift.

None of this makes installing a plugin a safe default. It makes the catalogue's own risk sorting legible. Before adding one, the checks a user can still do in a minute are the ones the gate cannot: read whether `mcp.json` holds a URL or a command, see which credential the manifest asks for and scope it down, and treat a remote server's tool list as unreviewed instructions that happen to arrive over HTTPS. Cursor has automated the part that can be automated. The rest is still yours.

## Sources

- Cursor, [cursor/plugins](https://github.com/cursor/plugins), checked 31 December 2026 (33,149 stars at check time; README plugin table counted at 607 entries, 574 categorised as Integrations; repository structure and auto-merge conditions)
- Cursor, [`scripts/check-new-plugin-pr.mjs`](https://github.com/cursor/plugins/blob/main/scripts/check-new-plugin-pr.mjs), checked 31 December 2026 (diff rules, blocked manifest keys and folders, fixed HTTPS requirement, git-objects-only design)
- Cursor, [`scripts/validate-plugins.mjs`](https://github.com/cursor/plugins/blob/main/scripts/validate-plugins.mjs), checked 31 December 2026 (Ajv schema validation, name matching, cross-manifest version check)
- Cursor, [GitHub plugin manifest and `mcp.json`](https://github.com/cursor/plugins/tree/main/third_party/github) and [Playwright `mcp.json`](https://github.com/cursor/plugins/tree/main/third_party/playwright), checked 31 December 2026 (remote HTTPS server with user token versus local `npx` command)
- zdoc.app, [GitHub Trending Repositories](https://zdoc.app/en/trending), checked 31 December 2026 (cursor/plugins first, 2,574 stars today)
