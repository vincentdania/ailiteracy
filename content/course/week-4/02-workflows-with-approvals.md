---
title: Build multi-step workflows with approvals
summary: Design a workflow as clear steps with a human checkpoint, chain skills together, and keep "draft, check, approve, act" as your default pattern.
minutes: 30
---

A **workflow** is a task with several steps that your agent can run from start to finish: gather information, process it, produce something, and (with your approval) act on it. In this lesson you will design and run one.

## The safe default pattern

```text
1. GATHER   read files, messages, web pages, calendar
2. PROCESS  summarise, compare, calculate, decide what is needed
3. DRAFT    produce the email, report, reply or plan
4. CHECK    the agent verifies its own work against your rules
5. APPROVE  you review; nothing leaves without your yes
6. ACT      save, send or update, then confirm what happened
```

Steps 1 to 4 are where agents save you time. Step 5 keeps you safe. Step 6 is often done by you at first (copying a draft into WhatsApp, pressing Send in your email app). As you build trust in a workflow, you can let the agent do more of step 6, one action at a time.

## Write the workflow down

Before running a workflow, write it as a short brief. Here is an example for a small business:

```text
Workflow: Monday customer follow-ups

Goal: no customer enquiry from last week is left without a reply.

1. Read my task file and find open tasks tagged #customers.
2. For each one, use the customer-reply-draft skill to draft a follow-up.
3. Check every draft: prices and policies only from business-facts.md,
   anything unknown marked [CHECK].
4. Show me all drafts in one message, numbered, with the customer's name.
5. Wait. For each draft I approve, mark the task as "follow-up drafted"
   with the task-capture skill. Do not send anything.
```

Notice that each step names the skill or source it uses, and step 5 says exactly what happens after approval.

## Chaining skills

You can name several skills at the start of one message to use them together, in order:

```text
/meeting-follow-up /task-capture Here are my notes from today's team meeting: ...
```

Hermes loads both skills: the first writes the summary, actions and email draft, and the second adds your own actions to your task list.

For a combination you use often, create a **bundle**, one slash command for several skills:

```bash
hermes bundles create meeting-wrapup --skill meeting-follow-up --skill task-capture
```

Then use `/meeting-wrapup` followed by your notes.

## Approval checkpoints that work

- **Ask for a clear question.** "Reply YES to save these tasks, or tell me what to change" is easier to answer than a long explanation.
- **Approve in batches.** Ten drafts in one numbered message, approved together, beats ten separate approvals.
- **Keep risky actions behind Hermes approvals.** With `approvals.mode` set to `manual` or `smart`, commands that delete or change things still ask you, even inside a workflow.
- **Use drafts in the real app.** When a connector supports saving drafts (for example email drafts), let the agent save drafts and send them yourself.

> **Stay safe:** Be most careful with workflows that read content from other people (emails, messages, web pages) *and* can act (send, delete, pay). That combination is where prompt injection does damage. Keep a human approval between reading and acting.

## Run and refine

1. Paste your workflow brief into a `/new` conversation and run it with realistic, non-private data.
2. Watch every step. Note where it was slow, wrong or unclear.
3. Improve the brief, or move repeated parts into a skill.
4. When it works reliably three times in a row, turn the brief itself into a skill, so "/monday-follow-ups" runs the whole thing.

> **Exercise:** Write a workflow brief for a real task in your work, using the six-step pattern, with at least one approval checkpoint. Run it twice with realistic sample data and record what you changed between runs.
