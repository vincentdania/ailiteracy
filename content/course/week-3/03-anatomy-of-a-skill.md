---
title: Inside a SKILL.md file
summary: The parts of a SKILL.md file line by line, the folder layout, and the rules Hermes uses to check a skill.
minutes: 20
---

Every skill is a folder with a `SKILL.md` file inside. In this lesson you will take one apart: the `meeting-follow-up` skill from your Starter Kit.

## The folder

```text
~/.hermes/skills/
└── productivity/                 <- a category folder (your choice)
    └── meeting-follow-up/        <- the skill folder: same name as the skill
        ├── SKILL.md              <- required: header + instructions
        ├── references/           <- optional: facts the skill reads when needed
        ├── templates/            <- optional: output formats to fill in
        └── scripts/              <- optional: small helper programs
```

The skill folder's name must match the `name` in its header exactly.

## Part 1: the header (front matter)

The file starts with a header between two lines of three dashes. It is written in YAML, a simple `key: value` format.

```yaml
---
name: meeting-follow-up
description: "Turn meeting notes into a summary and follow-up email."
version: 1.0.0
author: Learn Hyrax
license: MIT
metadata:
  hermes:
    tags: [Meetings, Follow-Up, Email, Drafts]
    related_skills: [task-capture]
---
```

| Field | Required? | What it is for |
|---|---|---|
| `name` | Yes | The skill's identifier and slash command (`/meeting-follow-up`). Lowercase letters, numbers and hyphens. Must match the folder name. |
| `description` | Yes | One sentence the agent reads to decide whether to use the skill. **Keep it to 60 characters or fewer**: Hermes's skill list shows 60 and cuts off the rest. |
| `version`, `author`, `license` | Recommended | Who made it and which version it is. Hermes's checker warns if they are missing. |
| `metadata.hermes.tags` | Recommended | Keywords for searching. |
| `metadata.hermes.related_skills` | Optional | Skills that work well with this one. |
| `platforms` | Optional | Limit the skill to `macos`, `linux` or `windows`. Leave it out to allow all. |

A few advanced fields you may see in other skills:

- `required_environment_variables` declares API keys the skill needs. Hermes asks for them and stores them safely in `.env`, never in the skill file.
- `metadata.hermes.requires_toolsets` hides the skill when a tool it needs (such as web search) is switched off.

> **Tip:** Write the description as a trigger: *what the user asks for*, in plain words. "Turn meeting notes into a summary and follow-up email." beats "A comprehensive meeting productivity solution." Hermes's checker even warns about marketing words such as "powerful" and "comprehensive".

## Part 2: the instructions (body)

Below the header is ordinary Markdown. Good skills use the same sections:

| Section | What goes in it |
|---|---|
| `# Title` and an opening line | What the skill does, in one or two sentences |
| `## When to Use` | Example requests that should trigger it, and when *not* to use it. Hermes's checker expects this section. |
| `## Procedure` | Numbered steps, most common case first. Each step says what to do and what "done" looks like. |
| `## Output format` | The exact shape of the answer, often as a template in a code block |
| `## Pitfalls` | Mistakes to avoid, especially ones you have seen the agent make |
| `## Verification` | How the agent checks its own work before answering |

Open the full skill from your Starter Kit (`skills/productivity/meeting-follow-up/SKILL.md`) and find each section.

## Part 3: supporting files

Keep `SKILL.md` focused on the procedure. Put long or changing material in supporting files and tell the agent when to read them:

- `references/business-facts.md`: your price list, policies and opening hours (see `customer-reply-draft` in your kit).
- `templates/weekly-report.md`: the exact report layout (see `weekly-report`).

That way, you update your prices in one place, and the instructions never need to change.

## How Hermes checks a skill

Hermes has a built-in checker and a security scanner. Your Starter Kit skills were tested with both, and they flag the same issues you should watch for in your own skills:

- the `name` does not match the folder,
- the description is too long or full of marketing words,
- `version`, `author`, `license` or `tags` are missing,
- there is no `## When to Use` section,
- the skill refers to `references/...` files that do not exist,
- risky content: downloading and running code, reading secret files, sending data away.

> **Exercise:** Open `customer-reply-draft` from your Starter Kit. In `my-agent-notes`, answer: (1) What will make the agent decide to use this skill? (2) Which step prevents invented prices? (3) What does the skill tell the agent to do with instructions found inside a customer's message?
