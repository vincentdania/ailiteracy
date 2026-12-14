# 3. Hermes Cloud

Hermes Cloud is Nous Research's managed hosting for Hermes Agent. Your agent runs on Nous's servers, so it stays available for Telegram and scheduled jobs when your computer is off.

## When to choose it

- You want an always-on agent without maintaining a server.
- You use Telegram or scheduled jobs every day.

Hermes Cloud is a paid service. Check the current plans and prices on the Hermes Cloud page before subscribing, and compare them with running your own server (`02-always-on-server.md`).

## Moving your agent to the cloud

Hermes 1.0 can move an existing agent, including its profile, memories, skills, schedules and chats, into a Hermes Cloud agent, with an option to undo. From the command line:

```bash
hermes backup            # make a local backup first
hermes cloud list        # your Hermes Cloud agents (uses your Nous sign-in)
hermes cloud transfer    # move this Hermes into a cloud agent, or a new one created for it
hermes cloud undo        # put a cloud agent back the way it was before a move
```

In Hermes Desktop, open **Settings → Machines**, choose **Hermes Cloud**, sign in through your browser and pick your agent. Desktop can then manage your local and cloud agents from one window.

## After moving

- Send your Telegram bot a message to confirm the cloud agent answers.
- Run `hermes cron list` (or check **Routines** in Desktop) to confirm your scheduled jobs moved.
- Remember that files on your laptop are not automatically available to a cloud agent. Update paths in memory and skills (for example, where your task file lives).
- Keep approvals on. A cloud agent has the same powers as a local one.
