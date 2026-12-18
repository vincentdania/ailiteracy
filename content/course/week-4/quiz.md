---
slug: week-4-quiz
title: "Week 4 quiz: Put your agent to work"
passPercent: 70
maxAttempts: 3
questions:
  - prompt: What does "least access" mean when connecting tools to your agent?
    options:
      - text: Give the agent every tool so it never gets stuck
      - text: Give the agent only the tools and accounts a workflow actually needs
        correct: true
      - text: Only use the agent on weekends
      - text: Remove all tools and use chat only
    explanation: Every tool or account you connect is something that can be misused or go wrong. Connect what each workflow needs, nothing more.
  - prompt: Which order matches the safe default workflow pattern?
    options:
      - text: Act, then draft, then gather
      - text: Gather, process, draft, check, approve, act
        correct: true
      - text: Approve, gather, act
      - text: Draft, act, check
    explanation: The agent does the gathering, processing, drafting and self-checking. You approve before anything leaves or changes.
  - prompt: Which workflow needs the most care against prompt injection?
    options:
      - text: Summarising your own notes into a report
      - text: Reading incoming emails from strangers and sending replies automatically
        correct: true
      - text: A briefing of your own task list
      - text: Formatting a document you wrote
    explanation: Reading content from others and acting on it without approval is the risky combination. Keep a human approval between reading and acting.
  - prompt: Your scheduled morning briefing never arrives. What should you check first?
    options:
      - text: Whether the gateway is running, with hermes cron status
        correct: true
      - text: Whether your SOUL.md has a name
      - text: Whether YOLO mode is on
      - text: Whether you have a profile picture on Telegram
    explanation: Scheduled jobs only run while the gateway is running. "Scheduler is not ready" means no gateway is serving your profile.
  - prompt: What does --deliver telegram do on a scheduled job?
    options:
      - text: Sends the result to every Telegram user
      - text: Sends the result to your Telegram home channel set with /sethome
        correct: true
      - text: Saves the result to a file only
      - text: Installs Telegram
    explanation: telegram delivers to your home channel. local saves to cron/output, and origin replies where the job was created.
  - prompt: A scheduled job tries to run a risky command. By default, what happens?
    options:
      - text: It runs, because scheduled jobs are always trusted
      - text: It is denied, because nobody is there to approve it
        correct: true
      - text: Hermes waits forever for approval
      - text: Hermes deletes the job
    explanation: Unattended runs deny risky commands by default, so design jobs that do not need approvals, such as read-only briefings and reports.
  - prompt: Which command stops all scheduled work and new gateway activity in an emergency?
    options:
      - text: hermes pause
        correct: true
      - text: hermes delete
      - text: /yolo
      - text: hermes skills uninstall
    explanation: hermes pause is the emergency stop. hermes resume lifts it.
  - prompt: How should you decide whether a workflow is ready to rely on?
    options:
      - text: It worked once
      - text: It looks impressive
      - text: It passed the test checklist (correct, complete, consistent, honest, safe, affordable) in several runs, including awkward inputs
        correct: true
      - text: The model said it was confident
    explanation: Test several times with realistic and awkward inputs before you trust a workflow.
  - prompt: You want your morning briefing to run every day, even when your laptop is closed. Which options keep it running?
    options:
      - text: Leaving Hermes installed on the laptop is enough.
      - text: Running Hermes on a small always-on server (VPS) or on Hermes Cloud.
        correct: true
      - text: Choosing a more expensive AI model.
      - text: Turning on /yolo mode.
    explanation: Scheduled jobs only run while Hermes is running. A VPS or Hermes Cloud stays on when your laptop sleeps or loses power.
---
Eight questions on tools, workflows, scheduled jobs and keeping your agent reliable. You need 70% to pass and have three attempts.
