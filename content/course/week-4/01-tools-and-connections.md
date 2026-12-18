---
title: Connect tools and services
summary: Choose which tools your agent can use, connect apps such as email and calendar through connectors, add MCP servers, and follow the rule of least access.
minutes: 25
---

This week your agent goes to work. First, decide what it can reach. Tools and connections are what let an agent act, and every one you add is also something that can go wrong. The rule for this lesson: **give your agent the least access that gets the job done.**

## Tools and toolsets

Hermes groups its abilities into **toolsets**. The main ones:

| Toolset | Lets the agent | Typical use |
|---|---|---|
| `web` / `search` | Search the web and read pages | Research, news, prices |
| `file` | Read and edit files | Notes, reports, task lists |
| `terminal` | Run commands on your computer | Setup tasks, file processing |
| `browser` | Control a web browser | Sites without an API |
| `memory`, `session_search` | Remember and recall | Personal context |
| `skills` | Load and manage skills | Everything in Week 3 |
| `cronjob` | Create scheduled jobs | Lesson 4 |
| `messaging` | Send messages through the gateway | Telegram delivery |
| `vision`, `image_gen`, `tts` | Read images, make images, speak | Screenshots, graphics, voice |

See what is switched on, and change it, with:

```bash
hermes tools
```

It opens an interactive menu where you can turn tools on or off, separately for the terminal, Desktop and each messaging platform. In Desktop, open **Capabilities → Tools**.

> **Tip:** Your Telegram agent does not need every tool your desktop agent has. Many people switch off `terminal` and `browser` for Telegram, so that a message from your phone can only read, search and draft.

You can also limit tools for a single run, which is useful for testing:

```bash
hermes chat --toolsets "web,file,skills" -q "Research the current price of diesel in Lagos and save a two-line summary to Documents/agent/notes.md"
```

## Connectors: email, calendar and other apps

If you use **Nous Portal**, Hermes can connect to common apps, such as email and calendar accounts, through **connectors**. You sign in to the app in your browser, and Hermes never sees your password.

- **Desktop:** open **Capabilities → Connectors** and connect the accounts you want.
- **Terminal:**

```bash
hermes connectors list              # what is available and connected
hermes connectors connect <app>     # opens your browser to sign in
hermes connectors accounts          # what you have connected
hermes connectors disconnect <app>  # remove access
```

> **Stay safe:** Connect accounts one at a time, for a specific workflow. For email, start with read access and drafts only. Keep the rule from Week 1: the agent prepares drafts and you send them.

## MCP servers

> **New word:** **MCP** (Model Context Protocol) is a common standard that lets AI agents use tools provided by other apps and services. Many companies publish an "MCP server" for their product.

If a service you use offers an MCP server, you can add it:

```bash
hermes mcp add <name> <url>        # a hosted MCP server
hermes mcp list                    # what you have added
hermes mcp test <name>             # check the connection
hermes mcp disable <name>          # switch it off without removing it
hermes mcp remove <name>
```

Only add MCP servers from the official company or a source you trust. An MCP server can give your agent new abilities, and it can also send your agent content and instructions. Review its tools with `hermes mcp configure <name>` and switch off the ones you do not need.

## Plan access for each workflow

For each workflow you plan in this week, fill in this table in `my-agent-notes`:

| Workflow | Reads | Writes or changes | Sends | Approval needed for |
|---|---|---|---|---|
| Morning briefing | Task file, calendar, web | Nothing | Telegram message to me | Nothing (read-only) |
| Customer replies | Customer message, business facts | Nothing | Nothing: drafts only | Sending (I send myself) |
| Weekly report | Task file, notes | Saves a report file | Nothing | Overwriting files |

If a workflow needs to send things to other people, spend money or delete data, keep a human approval step in it. That is the subject of the next lesson.

> **Exercise:** Run `hermes tools` and review what is enabled for the terminal and for Telegram. Switch off at least one tool you do not need on Telegram. Then fill in the access table for two workflows you want to build this week.
