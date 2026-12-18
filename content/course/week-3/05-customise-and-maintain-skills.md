---
title: Customise, protect and maintain your skills
summary: Adapt installed skills safely, control the skills your agent writes for itself, keep secrets out of skills and keep your library tidy.
minutes: 25
---

You now have bundled skills, installed skills and at least one of your own. This lesson covers looking after them: changing other people's skills safely, deciding what your agent may change, and keeping your library useful as it grows.

## Customising a skill someone else wrote

### Bundled skills

You can edit a bundled skill's `SKILL.md` directly. Hermes remembers that you changed it and keeps your version when it updates.

```bash
hermes skills list-modified        # bundled skills you have edited
hermes skills diff <name>          # what you changed compared with the original
hermes skills reset <name>         # stop tracking your change so updates apply again
hermes skills reset <name> --restore --yes   # go back to the original version
```

### Hub-installed skills

Edits to an installed hub skill can be overwritten by `hermes skills update --force`. If you want to change one substantially, make your own copy instead:

1. Copy its folder into your own category, for example `~/.hermes/skills/my-skills/`.
2. Rename the folder and the `name` in the header (for example, `pdf` becomes `pdf-invoices`).
3. Make your changes and test as in the last lesson.

### Small changes go in references

Often you do not need to change the instructions at all. To adapt `customer-reply-draft` from your Starter Kit to your business, replace `references/business-facts.md` with your prices and policies and `references/tone-examples.md` with your own replies. Updating your prices then never touches the procedure.

## Skills your agent writes for itself

Hermes can create new skills and improve existing ones when it learns a better way to do something. That can be useful, but you should review what it saves, just as you review memory.

Turn on approval for skill changes:

```bash
hermes config set skills.write_approval true
```

Then, when the agent wants to create or change a skill, the change waits for you:

```text
/skills pending       list waiting changes
/skills diff <id>     see exactly what would change
/skills approve <id>  accept it
/skills reject <id>   reject it
```

Protect a skill you are happy with so the agent can no longer change it (you can still edit it yourself):

```bash
hermes curator lock <skill-name>
```

> **Note:** Hermes also has a background **curator** that tidies up skills the agent created: it archives stale ones and merges overlaps. It never touches bundled or hub-installed skills, and archived skills can be restored. `hermes curator status` shows what it is doing.

## Keep secrets out of skills

A skill file is sent to the model whenever the skill is used, and you may share skills with others. So:

- **Never** write API keys, passwords, account numbers or customer data into `SKILL.md` or its reference files.
- If a skill genuinely needs a key, declare it in the header under `required_environment_variables`. Hermes then asks for it once and stores it in `.env`.
- Put sample data in references, not real customer records.

## Keep your library tidy

- **One job per skill.** "Weekly sales report" and "monthly sales report" can be one skill with a choice, or two clearly named skills. They should not overlap vaguely.
- **Distinct descriptions.** If two skills have similar descriptions, the agent may pick the wrong one. Rewrite one or remove it.
- **Remove what you do not use**, with `hermes skills uninstall <name>` for hub skills or by deleting your own skill folder.
- **Back up your own skills.** `hermes backup` includes them. You might also keep a copy of your `my-skills` folder in a private cloud drive.
- **Version your changes.** When you change a skill meaningfully, raise the `version` (1.0.0 to 1.1.0) and note what changed in `my-agent-notes`.

## Sharing a skill

A skill is just a folder, so you can zip it and share it with a colleague, who unzips it into their own `skills` folder. Before sharing, remove anything private from the references, and ask them to review it, as you learned in lesson 2, before installing.

> **Try it:** Use the `skill-safety-review` skill from your Starter Kit on a skill you found online: "Review this skill before I install it", then paste the skill's contents. Compare its verdict with your own checklist from lesson 2.

> **Exercise:** Turn on `skills.write_approval`. Adapt `customer-reply-draft` (or another kit skill) to your own work by replacing its reference files, and test it with two realistic examples.
