# 5. Backups and updates

## Back up

```bash
hermes backup                  # full backup: settings, skills, memory, sessions, schedules
hermes backup --quick          # quick snapshot of critical files only
hermes backup -o ~/Backups/hermes-$(date +%F).zip
```

The zip contains your API keys. Store it privately (an encrypted drive or private cloud folder), never in email or chat.

**When:** monthly, before updating, and before any big change (new model, moving to a server or Hermes Cloud).

## Restore

```bash
hermes import <path-to-backup.zip>
```

## Update

```bash
hermes backup --quick
hermes update
hermes config check      # if it reports missing settings: hermes config migrate
hermes doctor
```

Desktop users can also accept updates when the app offers them. Your settings, memories, skills and edited bundled skills are kept.

## Monthly maintenance (15 minutes)

1. `hermes update`, then `hermes doctor`
2. `hermes cron list` and `hermes cron runs`: remove jobs you no longer use, fix failing ones
3. `hermes skills list`: remove skills you do not use; `hermes skills check` for updates
4. Review memory (`/journey` or the files in `memories/`): remove stale or sensitive entries
5. `hermes insights`: check costs
6. `hermes backup`
