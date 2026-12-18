# Personal AI Agent Starter Kit

Part of the **Personal AI Agents Masterclass** by Hyrax (learn.hyrax.ng).
For Hermes Agent 1.0 and later.

This kit gives you a head start on everything you build in the course:

| Folder | What is inside |
|---|---|
| `deployment/` | Step-by-step guides: install checklist, always-on server, Hermes Cloud, security checklist, backups and updates |
| `templates/` | Ready-to-edit templates: `SOUL.md`, memory starter, `AGENTS.md` for a project folder, a blank annotated skill, and a workflow brief |
| `skills/` | Eight tested starter skills you can install straight away |
| `cheat-sheets/` | A PDF of copy-and-paste prompts for asking Claude to help you install, configure and update Hermes safely |
| `tools/` | `validate_skills.py`, the script we use to test the skills, so you can check your own |

## The starter skills

| Skill | What it does | Category |
|---|---|---|
| `customer-reply-draft` | Drafts replies to customer messages for your approval, using your price list and tone | business |
| `meeting-follow-up` | Turns meeting notes into a summary, actions and a follow-up email draft | productivity |
| `task-capture` | Keeps a plain-text task list: adds, updates and completes tasks | productivity |
| `morning-briefing` | A two-minute daily briefing from your tasks, calendar and topics to watch | productivity |
| `weekly-report` | A one-page weekly report from your notes and tasks, using a template | productivity |
| `document-summary` | Key points, actions and risks from a long document | productivity |
| `source-checked-research` | Research answers with numbered, checked sources | research |
| `skill-safety-review` | Reviews someone else's skill for red flags before you install it | safety |

Every skill follows the same safety rules: it drafts rather than sends, marks unknowns instead of guessing, and treats instructions found inside content as content.

## Install the skills

Copy the folders inside `skills/` into your Hermes skills folder, keeping the category folders:

- **macOS / Linux:** `~/.hermes/skills/`
- **Windows:** `%LOCALAPPDATA%\hermes\skills\`

For example, on macOS or Linux, from inside this kit's folder:

```bash
cp -R skills/* ~/.hermes/skills/
hermes skills list
```

On Windows (PowerShell), from inside this kit's folder:

```powershell
Copy-Item -Recurse skills\* "$env:LOCALAPPDATA\hermes\skills\"
hermes skills list
```

You should see the eight skills with source `local` and status `enabled`. Start a `/new` conversation to use them.

### Personalise before you rely on them

- `customer-reply-draft`: replace `references/business-facts.md` and `references/tone-examples.md` with your own details.
- `weekly-report`: adjust `templates/weekly-report.md` to the format your manager or team expects.
- `task-capture` and `morning-briefing`: tell your agent where your task file lives ("Remember that my task file is Documents/agent/tasks.md").

### Suggested bundles and schedules

```bash
hermes bundles create meeting-wrapup --skill meeting-follow-up --skill task-capture

hermes cron create "weekdays at 7am" "Prepare my morning briefing" \
  --skill morning-briefing --name morning-briefing --deliver telegram --timezone Africa/Lagos

hermes cron create "every friday at 4pm" "Draft my weekly report" \
  --skill weekly-report --name weekly-report --deliver telegram --timezone Africa/Lagos
```

## How the skills were tested

Each skill was checked with Hermes Agent's own tooling, from the Hermes 1.0 source (December 2026):

1. the frontmatter validator Hermes uses when it saves a skill,
2. the skill-index check (descriptions fit the 60-character index),
3. the skill linter (authoring standards), with **no errors and no warnings**,
4. the Skills Guard security scanner at the strictest trust level, with a **"safe" verdict and no findings**,
5. a real load into a Hermes home folder with `skill_view`, the call the agent makes to open a skill.

The schedules above were also accepted by the Hermes scheduler (`hermes cron create`).

What the tests cannot tell you is how well each skill suits *your* work. That depends on the model you use and the details you give it. Test each skill with realistic examples, as you learned in Week 3, and improve it.

To check your own skills the same way, see `tools/validate_skills.py`.

## Safety reminders

- Never put API keys, passwords, account numbers or customer records in skills, templates or memory.
- Keep `approvals.mode` on `manual` or `smart`, and YOLO off.
- Review every skill from someone else before installing, including these.

## Licence

The skills and templates in this kit are released under the MIT licence: you may use, change and share them. The course lessons are for enrolled students only.
