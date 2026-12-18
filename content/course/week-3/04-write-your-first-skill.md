---
title: Write your first skill
summary: Turn one of your own repeated tasks into a working SKILL.md, install it, test it with realistic examples and improve it.
minutes: 40
---

Now you will write a skill for a task from your own work. Pick something you do at least weekly, that takes 10 to 60 minutes, and where a draft would be useful even if you still review it. Good first skills:

- replying to a common type of enquiry,
- turning notes into a standard document,
- preparing a weekly or monthly summary,
- checking a document against a checklist.

## Step 1: write down your method

Before writing the skill, answer these in `my-agent-notes`:

1. **Trigger:** what would you type to ask for this? Write three different ways.
2. **Inputs:** what does the agent need from you, or from files?
3. **Steps:** how do you do it now? List four to eight steps.
4. **Output:** what does a good result look like? Paste an example.
5. **Rules:** what must never happen (invented numbers, sending without approval, wrong tone)?

Your answers become the sections of the skill.

## Step 2: create the folder and file

Choose a name in lowercase with hyphens, for example `invoice-reminder`.

**On macOS or Linux:**

```bash
mkdir -p ~/.hermes/skills/my-skills/invoice-reminder
```

**On Windows (PowerShell):**

```powershell
mkdir "$env:LOCALAPPDATA\hermes\skills\my-skills\invoice-reminder"
```

Then create a file called `SKILL.md` inside that folder with any plain-text editor. Your Starter Kit includes a blank, annotated template in `templates/skill-template/SKILL.md` to copy from.

## Step 3: write the skill

Here is a complete example to adapt:

```markdown
---
name: invoice-reminder
description: "Draft polite reminders for unpaid invoices."
version: 1.0.0
author: Your Name
license: MIT
metadata:
  hermes:
    tags: [Invoices, Payments, Customers, Drafts]
---

# Invoice reminder

Draft a polite payment reminder for an unpaid invoice, matched to how late it is.

## When to Use

- "Remind <customer> about invoice <number>", "chase this payment".
- Don't use for disputes or legal demands. Tell me those need my attention.

## Procedure

1. Get the customer name, invoice number, amount, due date and channel (WhatsApp or email) from my message. Ask for anything missing.
2. Work out how many days overdue it is, using today's date in WAT.
3. Choose the tone: 1–7 days friendly; 8–30 days firm; over 30 days firm and offer a call.
4. Write the draft. Amount as ₦125,000. Include the invoice number and how to pay: "via the account details on your invoice". Never write bank details yourself.
5. Under the draft, list anything you assumed.

## Output format

DRAFT (<channel>)
<message>

NOTES
- <assumptions>

## Pitfalls

- Never threaten legal action or add late fees unless I say so.
- Never say the message was sent.

## Verification

The amount, invoice number and due date match what I gave you exactly.
```

> **Tip:** Write instructions as if for a new, careful assistant on their first day: specific, ordered and with examples. Avoid vague words like "appropriate" and "professional" on their own. Say what they mean.

## Step 4: check that Hermes sees it

```bash
hermes skills list
```

> **You should now see:** your skill listed with source `local` and status `enabled`. In Desktop it appears under **Capabilities → Skills**.

> **If it didn't work:** If the skill is missing, check that the file is called exactly `SKILL.md` (capital letters), that it starts with `---` on the very first line, and that the `name` matches the folder name.

## Step 5: test it

Start a `/new` conversation and test three ways:

1. **Natural request:** "Remind Mr Okafor about invoice 0042 for ₦125,000, due 1 December, on WhatsApp." Did the agent pick your skill?
2. **Direct call:** `/invoice-reminder Mrs Bello, invoice 0051, ₦40,000, due yesterday, email`
3. **Edge case:** leave out the amount. Does it ask instead of guessing?

From the terminal you can run one quick test without opening a chat:

```bash
hermes chat --skills invoice-reminder -q "Remind Mr Okafor about invoice 0042 for ₦125,000, due 1 December, on WhatsApp."
```

## Step 6: improve it

For each test, note what went wrong and fix the skill, not the prompt:

| Problem | Fix in the skill |
|---|---|
| The agent did not use the skill | Make the description match how you ask. Add example requests to **When to Use**. |
| It skipped a step | Make the step more specific, and say what "done" looks like. |
| The format varies | Add an exact template under **Output format**. |
| It invented something | Add a rule under **Pitfalls** and a check under **Verification**. |

Changes take effect in the next new conversation. Two or three rounds of testing usually produce a reliable skill.

> **Exercise:** Write, install and test one skill from your own work. Keep your three test requests and the final SKILL.md: you will submit them this week.
