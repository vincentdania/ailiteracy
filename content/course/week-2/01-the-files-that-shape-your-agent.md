---
title: The files that shape your agent
summary: Meet SOUL.md, USER.md, MEMORY.md, AGENTS.md, config.yaml and .env, learn what each one controls and find them on your computer.
minutes: 15
---

Much of what makes Hermes *your* agent lives in a few plain-text files. You can open them, read them and change them with any text editor. Knowing which file does what is the key skill of this week.

## Find your Hermes folder

| System | Folder |
|---|---|
| macOS and Linux | `~/.hermes/` (the `~` means your home folder) |
| Windows | `%LOCALAPPDATA%\hermes\` |

The folder is hidden by default. Two easy ways to open it:

- **Ask Hermes:** "Show me the full path of your home folder and list the files in it."
- **On a Mac:** in Finder press **Command + Shift + G**, type `~/.hermes` and press Enter. **On Windows:** press **Windows + R**, type `%LOCALAPPDATA%\hermes` and press Enter.

You can also print the exact locations from the terminal:

```bash
hermes config path      # where config.yaml is
hermes config env-path  # where .env is
```

## Which file does what

| File | What it holds | Who writes it |
|---|---|---|
| `SOUL.md` | The agent's identity: personality, tone, style, what to avoid | **You** |
| `memories/USER.md` | Facts about you: name, role, preferences, how you like answers | The agent, when you ask it to remember something about you |
| `memories/MEMORY.md` | The agent's own notes: facts about your setup, conventions, lessons learned | The agent |
| `AGENTS.md` | Instructions for one project folder: what the project is, where things are, how to work in it | You, inside a project folder |
| `config.yaml` | Settings: model, approvals, tools, memory options | You, through `hermes config set`, Desktop settings or the setup wizard |
| `.env` | Secrets: API keys and tokens | You, through setup, `hermes config set` or Desktop settings |
| `skills/` | Saved procedures (Week 3) | You, installed skills, and the agent |

> **New word:** A **system prompt** is the hidden instructions sent to the model before your message. Hermes builds it from SOUL.md, your memory files, the current project's AGENTS.md and a short list of skills.

## How they fit together

```text
 Every conversation starts with:
 +--------------------------------------------------+
 | SOUL.md        -> who the agent is and its tone  |
 | USER.md        -> who you are                    |
 | MEMORY.md      -> what it has learned            |
 | AGENTS.md      -> rules for the current project  |
 | skill list     -> procedures it can load         |
 +--------------------------------------------------+
 then your message.
```

Two things to remember:

1. **Changes apply to new conversations.** The files are read when a conversation starts. After you edit one, start a `/new` chat to see the effect.
2. **Memory is small on purpose.** `MEMORY.md` holds about 2,200 characters and `USER.md` about 1,375. That keeps every conversation fast and cheap. Detailed procedures belong in skills, not memory.

## Where things go

When you want your agent to know something, ask: *is this about how it should behave, about me, or about a task?*

| Example | Put it in |
|---|---|
| "Be concise. Use Nigerian English spelling. Never use emojis." | `SOUL.md` |
| "I run a catering business in Ibadan. My customers mostly order on WhatsApp." | `USER.md` (ask the agent to remember it) |
| "The sales sheet is in Documents/Sales/2026.xlsx." | `MEMORY.md` (ask the agent to remember it) |
| "In this folder, all reports use the template in templates/report.md." | `AGENTS.md` in that folder |
| "Here is exactly how to write my weekly sales summary, step by step." | A **skill** (Week 3) |
| An API key | `.env`, through settings, never in a chat |

> **Stay safe:** Never put passwords, keys, account numbers or ID numbers in SOUL.md, memory or AGENTS.md. These files are sent to the model with every conversation.

> **Exercise:** Open your Hermes folder and find `SOUL.md`. Hermes created a starter version for you. Read it, and in `my-agent-notes` write two things you like about it and two things you want to change. You will rewrite it in the next lesson.
