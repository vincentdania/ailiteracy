# 4. Security checklist

Review this when you set up your agent and every month after.

## Secrets
- [ ] API keys and tokens are only in Hermes settings (`.env`), never in chats, SOUL.md, memory, skills, AGENTS.md or screenshots
- [ ] Provider spending limit or prepaid credit is set
- [ ] Keys rotated in the last few months, and immediately after any leak
- [ ] Backups stored privately (they contain your keys)

## Approvals
- [ ] `approvals.mode` is `manual` or `smart`, never `off`
- [ ] YOLO is off in normal use
- [ ] `command_allowlist` reviewed (`hermes config show`): nothing you do not recognise
- [ ] Optional: `approvals.deny` patterns for commands you never want run

## Telegram and other channels
- [ ] Allowed users list contains only your own user ID (and people you deliberately added)
- [ ] "Allow all users" is not set
- [ ] Unneeded tools are switched off for messaging platforms (`hermes tools`)

## Skills and connections
- [ ] Every third-party skill was inspected (and reviewed with `skill-safety-review`) before installing
- [ ] `skills.write_approval` is on, or you review agent-created skills regularly
- [ ] Connected accounts (connectors, MCP servers) are only those you use; unused ones disconnected
- [ ] Workflows that read other people's content and can act on it have a human approval step

## Memory
- [ ] Memory contains no passwords, PINs, account numbers, ID numbers or health information
- [ ] Optional: `memory.write_approval` is on

## Computer
- [ ] Computer is locked when you leave it, and uses a strong password
- [ ] Hermes is up to date (`hermes update`)
- [ ] On a work computer, your employer's AI policy allows this use

## In an emergency
- `hermes pause` stops all scheduled work and new gateway activity. `hermes resume` restarts it.
- Revoke a leaked bot token with `/revoke` in @BotFather.
- Delete a leaked API key in your provider's dashboard and create a new one.
