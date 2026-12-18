---
name: weekly-report
description: "Write my weekly progress report from notes and tasks."
version: 1.0.0
author: Learn Hyrax
license: MIT
metadata:
  hermes:
    tags: [Reports, Weekly, Writing, Planning]
    related_skills: [task-capture, morning-briefing]
---

# Weekly report

Turn the week's notes, completed tasks and numbers into a clear one-page report, using the template in `templates/weekly-report.md`.

## When to Use

- "Write my weekly report", "summarise my week for my manager", "prepare the Friday update".
- A scheduled job on Friday afternoon that names this skill.

## Procedure

1. **Collect sources.** Use what the user provides in the conversation, plus the task file and notes folder named in memory (if any). Read them with `read_file`. List the sources you used.
2. **Sort into sections.** Completed, in progress, blocked (and what would unblock it), numbers, next week's priorities.
3. **Fill the template.** Read `templates/weekly-report.md` and follow its structure and headings exactly.
4. **Keep it short.** One page. Bullets of one line each. Lead each section with the most important item.
5. **Mark gaps.** If a number or status is missing, write `[CHECK: ...]` rather than estimating.
6. **Save a copy** only if the user asked for it, to the folder they named, with the file name `weekly-report-YYYY-MM-DD.md`. Ask before overwriting an existing file.

## Pitfalls

- Never claim work was done that is not in the sources.
- Keep private details (customer names, salaries) out unless the user included them for this report.
- The report is a draft for the user to review and send.

## Verification

Every completed item can be traced to a source; every number has a source or a `[CHECK]`; the output matches the template headings.
