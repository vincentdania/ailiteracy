---
title: Give your agent useful memory
summary: How Hermes remembers you between conversations, what to save, how to check and edit memory, and how to keep it accurate and private.
minutes: 20
---

Without memory, every conversation starts from zero. With good memory, your agent already knows your role, your business, your preferences and the facts it needs. In this lesson you will fill your agent's memory on purpose, check it and keep it tidy.

## How memory works in Hermes

Hermes keeps two small memory files in your Hermes folder, under `memories/`:

| File | Holds | Size limit |
|---|---|---|
| `USER.md` | Facts about you | About 1,375 characters |
| `MEMORY.md` | The agent's notes about your setup, conventions and lessons learned | About 2,200 characters |

Both are loaded at the start of every conversation. Hermes adds, edits and removes entries itself using its memory tool, usually when you ask it to remember something, and sometimes when it notices something worth keeping.

It can also search your past conversations when it needs details that are not in memory.

> **Note:** A memory change saved during a conversation takes effect in the *next* conversation, because memory is loaded when a conversation starts.

## Fill your memory on purpose

Start a `/new` conversation and tell your agent about yourself in one message. Here is an example to adapt:

```text
Please remember these facts about me in your user memory:
- My name is Tolu Adeyemi. Call me Tolu.
- I run a small events and catering business in Ibadan with three staff.
- Most customers contact us on WhatsApp and Instagram.
- I prefer short answers with bullet points, and drafts I can paste straight into WhatsApp.
- My working hours are 8am to 6pm WAT, Monday to Saturday.
```

Then add facts the agent needs about your setup:

```text
Please save to your own memory notes:
- My weekly orders spreadsheet is Documents/Orders/orders-2026.xlsx.
- Invoices use the template in Documents/Templates/invoice.docx.
```

> **Important:** Some models say they saved something without actually doing it. Always check. Ask "What do you have in memory about me?", or open the files yourself.

## Check and edit memory

- **Ask:** "List everything in your memory files, word for word."
- **Open the files:** `memories/USER.md` and `memories/MEMORY.md` in your Hermes folder. You can edit them with a text editor, but keep the format the agent uses.
- **In a terminal chat:** `/journey` shows a timeline of memories and skills your agent has learned, and lets you edit or delete entries.

To remove something, simply ask: "Remove the entry about my old office address from your memory."

## Require approval for memory writes

If you prefer to approve every change to memory, turn on the approval gate:

```bash
hermes config set memory.write_approval true
```

You can also switch it in a chat with `/memory approval on`. Then, when the agent wants to save something, it is held until you review it:

```text
/memory pending        shows waiting changes
/memory approve all    accepts them
/memory reject 2       rejects one
```

This is a good setting while you learn what your agent chooses to remember.

## What not to save

> **Stay safe:** Memory is sent to the model with every conversation. Never store passwords, PINs, API keys, card or account numbers, BVN, NIN, medical details or other people's private information. If something like that is saved by accident, delete the entry straight away.

## Keep memory useful

- **Facts, not procedures.** "Invoices use template X" is a memory. "How to create an invoice in eight steps" is a skill (Week 3).
- **Stable facts, not today's to-do list.** Short-lived details belong in the conversation.
- **Tidy up when it is full.** When the agent says memory is nearly full, ask it to combine and shorten entries.
- **Use profiles for separate roles.** If you want one agent for your business and another for your studies, Hermes **profiles** keep completely separate memory, skills and settings (`hermes profile create study`). One profile is enough for this course.

> **Exercise:** Give your agent at least five facts about you and two about your setup. Start a `/new` chat and ask, "What do you know about me and how I like to work?" Screenshot the answer for this week's assignment.
