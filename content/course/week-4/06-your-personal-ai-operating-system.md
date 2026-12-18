---
title: Assemble your personal AI operating system
summary: Bring identity, memory, skills, tools and schedules together into one system that supports your week, and plan your final project.
minutes: 25
---

Over four weeks you have built the parts of a personal AI agent. This lesson puts them together into what we call your **personal AI operating system**: one agent, set up around how you actually work, that saves you time every week without taking risks on your behalf.

## The five layers

```text
+-------------------------------------------------------------+
| 5. ROUTINES    scheduled briefings, reports, reminders       |
| 4. WORKFLOWS   multi-step tasks with approval checkpoints    |
| 3. SKILLS      your procedures, installed and self-written   |
| 2. CONTEXT     SOUL.md, memory, task file, reference files   |
| 1. FOUNDATION  Hermes, a model, tools, Telegram, safety      |
+-------------------------------------------------------------+
```

Each layer depends on the ones below it. If a routine misbehaves, check the skill it uses, then the context it reads, then the foundation.

## A week with your agent

Here is how one student's system might look. Adapt it to your own work:

| When | What happens | Layer |
|---|---|---|
| Weekdays 7am | Morning briefing on Telegram: today's tasks, events and one focus | Routine |
| During the day | "Add this to my tasks" from Telegram after calls | Skill: `task-capture` |
| After meetings | `/meeting-wrapup` turns notes into actions and an email draft | Workflow and bundle |
| Customer messages | Paste a message, get a draft reply to check and send | Skill: `customer-reply-draft` |
| Fridays 4pm | Weekly report draft, ready to review | Routine |
| Monthly | Review memory, skills, jobs and costs; back up | Maintenance |

## Your operating manual

Create a file called `my-ai-operating-system.md` (keep it in your notes, not in your agent's memory) with:

1. **Setup:** where Hermes runs, the model, Telegram, approval mode.
2. **Context:** what SOUL.md says in one line; where the task file and reference files are.
3. **Skills:** the skills you use and what each is for.
4. **Workflows and routines:** name, trigger or schedule, what it reads, what it produces, where approval happens.
5. **Rules:** what the agent may do alone, what needs approval, what it must never do.
6. **Maintenance:** your weekly and monthly checks.

This document is also the backbone of your final project.

## Plan your final project

Your final project shows your agent doing useful work for you. Read the brief on the **Final project** page, then plan:

- **One real problem** from your work or studies, ideally the task you wrote down in the first lesson.
- **At least one skill you wrote** and at least one scheduled job or multi-step workflow.
- **A clear approval point** for anything that sends, deletes, spends or shares.
- **Evidence:** screenshots of it working, and an honest note on what still needs improving.

> **Tip:** A small workflow that you really use every week makes a better project than an impressive one you will never run again.

## Where to go next

- **Move to always-on:** if your agent has become part of your week, consider Hermes Cloud or a small server (see the deployment guide in your Starter Kit).
- **Add one workflow a month.** Choose the next most repetitive task, write it down, turn it into a skill, test it, then schedule it.
- **Share what works.** Post your best skill (with private details removed) in the community, and review someone else's.
- **Keep learning live.** Suggest topics for upcoming live classes, and vote for the ones you want.

> **Exercise:** Write your `my-ai-operating-system.md` with all six sections, then start your final project.
