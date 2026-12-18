# 3. Hermes Cloud

Hermes Cloud is Nous Research's managed hosting for Hermes Agent. Your agent runs on Nous's servers, so it stays available for Telegram and scheduled jobs when your computer is off.

## When to choose it

- You want an always-on agent without maintaining a server.
- You use Telegram or scheduled jobs every day.

## What it costs

Each paid Nous Portal plan includes one Cloud agent and monthly model credit (prices checked 18 December 2026, in US dollars; confirm on Nous Portal before subscribing):

| Plan | Price | Model credit each month | Included Cloud agent |
|---|---|---|---|
| Plus | $20 a month | $22 | 4 GB memory, 25 GB storage |
| Super | $100 a month | $110 | 4 GB memory, 100 GB storage |
| Ultra | $200 a month | $220 | 8 GB memory, 100 GB storage |

The free plan has no Cloud agent. Extra or larger agents are charged per day from your Nous credit, and Portal shows the price before you create one. Compare this with running your own server (`02-always-on-server.md`), which costs about €6 to $24 a month for the server plus your model bill. Course lesson "Choose where your agent lives" (Week 4) compares all the options.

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
