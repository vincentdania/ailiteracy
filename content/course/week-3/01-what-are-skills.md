---
title: What are skills?
summary: How skills turn your best procedures into reusable abilities, how Hermes decides when to load one, and how to use the skills that come with Hermes.
minutes: 15
---

Think about a task you do often, such as turning meeting notes into action items or writing a weekly report. You have a way of doing it: steps, a format, things to check, mistakes to avoid. A **skill** writes that method down once so your agent can follow it every time.

> **New word:** A **skill** is a folder containing a `SKILL.md` file: a plain-text set of instructions, with a short header, that tells the agent when and how to do a particular task. It can also include templates, reference notes and small scripts.

## Why skills matter

Without a skill, you explain your method every time, and the agent does it slightly differently each time. With a skill:

- **The quality is consistent.** The same steps, format and checks every time.
- **Your prompts get short.** "Do my weekly report" is enough.
- **Context stays small.** Hermes does not load every skill into every conversation. It shows the model a short list of skill names and one-line descriptions, and loads a skill's full instructions only when the task needs it.
- **Skills are shareable.** A good skill can be copied to another agent or shared with colleagues.

## How Hermes uses skills

```text
1. You: "Turn these meeting notes into action items."
2. Hermes sees its skill list, including:
     meeting-action-items: Turn meeting notes into cited decisions, owners, tickets.
3. It loads that skill's full SKILL.md.
4. It follows the procedure and returns the result in the skill's format.
```

This is why the one-line **description** of a skill matters so much: it is how the agent decides whether a skill fits. You will write good descriptions in the next lessons.

You can also call a skill directly by typing a slash and its name, followed by your request:

```text
/meeting-action-items here are my notes from today's staff meeting: ...
```

## Skills that come with Hermes

Hermes ships with a set of **bundled skills** covering productivity, research, email, notes, creative work and software development. A few examples:

| Skill | What it does |
|---|---|
| `meeting-action-items` | Turns meeting notes into decisions, owners and follow-ups |
| `weekly-review-planning` | Helps you review the week and plan the next |
| `document-to-action-items` | Pulls tasks out of documents |
| `pdf` | Works with PDF files |
| `grounded-citations` | Keeps research answers tied to sources |

The exact list changes as Hermes updates. To see yours:

- **Desktop:** open **Capabilities → Skills**. Installed skills have on/off switches, and an optional catalog lists more skills you can install with one click.
- **Terminal:**

```bash
hermes skills list
```

## Agents that write their own skills

Hermes can also create and improve skills itself when it learns a better way to do something you asked for. That is powerful, and you should stay in charge of it. In lesson 5 you will turn on approval for skill changes, so nothing is saved without your review.

> **Try it:** Open your skills list in Desktop or with `hermes skills list`. Pick one bundled skill related to your work and try it with a real (non-private) example, either by asking naturally or by typing `/skill-name` followed by your request. Note in `my-agent-notes` what it did well and what you would change.
