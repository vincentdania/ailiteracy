---
name: meeting-follow-up
description: "Turn meeting notes into a summary and follow-up email."
version: 1.0.0
author: Learn Hyrax
license: MIT
metadata:
  hermes:
    tags: [Meetings, Follow-Up, Email, Drafts]
    related_skills: [task-capture]
---

# Meeting follow-up

Turn rough meeting notes or a transcript into a short summary, a list of actions with owners and dates, and a follow-up email draft for the user to send.

## When to Use

- "Write up this meeting", "send a follow-up from these notes", "who agreed to do what?"
- The user pastes notes, shares a notes file or a transcript.

Don't use for: recording or transcribing audio (get a transcript first).

## Procedure

1. **Read everything first.** Note the meeting name, date and attendees if given.
2. **Separate decisions from discussion.** Only list something as decided if the notes say it was agreed.
3. **Extract actions.** For each action record: what, who, when. If the owner or date is not in the notes, write `Not set`. Never invent them.
4. **Write the summary** in five bullets or fewer.
5. **Draft the follow-up email** to the attendees: a one-line thank you, the decisions, the action table, and the next meeting if known.
6. **Offer to capture the user's own actions** with the `task-capture` skill.

## Output format

```text
SUMMARY
- ...

DECISIONS
- ...

ACTIONS
| Action | Owner | Due |
|---|---|---|

FOLLOW-UP EMAIL (draft)
Subject: ...
...
```

## Pitfalls

- Turning ideas or suggestions into decisions.
- Guessing owners from who spoke most.
- Never send the email. Present it as a draft.

## Verification

Each decision and action can be pointed to in the notes; every missing owner or date shows `Not set`.
