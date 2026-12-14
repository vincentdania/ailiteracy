---
name: task-capture
description: "Add tasks from messages or notes to my task list."
version: 1.0.0
author: Learn Hyrax
license: MIT
metadata:
  hermes:
    tags: [Tasks, To-Do, Planning]
    related_skills: [morning-briefing, weekly-report]
---

# Task capture

Keep one plain-text task list that the user and the agent can both read. Capture new tasks from messages, notes and conversations, and mark tasks done.

## When to Use

- "Add this to my tasks", "remind me to...", "what's on my list?", "mark X as done".
- After `meeting-follow-up`, to capture the user's own actions.

## The task file

- Location: the path stored in memory as the task file. If none is stored, propose `Documents/agent/tasks.md`, ask the user to confirm, then save the confirmed path to memory.
- Format, one task per line:

```text
- [ ] Send quote to Mrs Bello (due 2026-12-16) #customers
- [x] Pay electricity bill (done 2026-12-14)
```

Dates are `YYYY-MM-DD`. Tags start with `#`.

## Procedure

1. **Read the current file** with `read_file` (create it with a `# Tasks` heading if it does not exist, after the user confirms the path).
2. **Extract tasks** from what the user shared: one action per task, starting with a verb. Add a due date only if one was stated. Turn "tomorrow" or "Friday" into a real date using today's date in the user's time zone.
3. **Avoid duplicates.** If a very similar open task exists, update it instead of adding another.
4. **Show the changes** you plan to make (added, updated, completed) and apply them with `patch`. Ask before removing any task.
5. **Confirm** with the list of changes made.

## Pitfalls

- Inventing due dates.
- Rewriting the whole file instead of patching lines, which can lose the user's own edits.
- Storing passwords or account numbers in tasks. Refuse and suggest a password manager.

## Verification

Read the file again after editing and confirm the changes are present and nothing else changed.
