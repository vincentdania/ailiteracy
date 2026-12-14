---
title: What is a personal AI agent?
summary: The difference between a chatbot and an agent, the five parts of Hermes Agent, and what an agent should and should not do for you.
minutes: 15
---

You have probably used a chat assistant: you type a question, it types an answer, and then it waits for you. A **personal AI agent** goes further. It can remember who you are, use tools you allow, follow procedures you taught it, run tasks on a schedule and reach you where you already are, such as Telegram.

> **New word:** An **agent** is an AI system that can take steps towards a goal, such as searching, reading a file, drafting a document or checking a calendar, instead of only replying with text.

## Chatbot or agent?

| | Chat assistant | Personal AI agent |
|---|---|---|
| Starts work | Only when you type | When you ask, or on a schedule you set |
| Remembers you | Mostly within one chat | Keeps notes about you and your work between chats |
| Uses tools | Limited, decided by the app | The tools you switch on: web search, files, browser, calendar and more |
| Follows your procedures | You paste instructions each time | You save them once as a **skill** and reuse them |
| Where you talk to it | One app or website | Its own app, the terminal, Telegram and other channels |
| Who controls it | The company that runs it | You: your computer or your cloud agent, your settings, your rules |

## Meet Hermes Agent

In this course we use **Hermes Agent**, an open-source agent made by Nous Research. Version 1.0 was released in December 2026. It is free to use, it runs on your own computer or in Nous Research's managed Hermes Cloud, and it works with many different AI models.

Hermes has five parts that you will get to know week by week:

1. **The model** is the "brain" that reads and writes. Hermes does not include one: you connect a model from a provider such as Nous Portal or OpenRouter (Week 1).
2. **Memory and identity** are plain-text files that tell the agent who it is, who you are and what it has learned (Week 2).
3. **Tools** are the actions it can take: searching the web, reading and writing files, running commands, using a browser, sending messages (Weeks 1 and 4).
4. **Skills** are saved procedures written in `SKILL.md` files: "when I ask for X, here is exactly how to do it" (Week 3).
5. **The gateway** connects your agent to messaging apps such as Telegram and runs scheduled jobs (Weeks 2 and 4).

```text
            You (app, terminal or Telegram)
                         |
                         v
   +-------------------------------------------+
   |              Hermes Agent                 |
   |  identity + memory  |  skills  |  tools   |
   +-------------------------------------------+
                         |
                         v
           AI model from your chosen provider
```

When you send a message, Hermes adds your identity file, your memory notes and a short list of available skills to it, sends everything to the model, and lets the model decide which tools or skills to use. The model's answer comes back to you, sometimes after several tool steps.

## What an agent is good at

Personal agents shine at work that is **repetitive, text-heavy and easy to check**:

- Turning rough notes into a clean summary, email draft or report.
- Gathering information from several web pages into one briefing.
- Preparing a weekly plan from your task list and calendar.
- Drafting replies to common customer questions for you to approve.
- Reminding you of deadlines and following up on unfinished items.

## What it should not do on its own

An agent is a capable assistant, not an employee you can leave unsupervised with your bank account. Throughout this course you will follow three rules:

1. **Drafts, not sends.** The agent prepares emails, messages and posts. You review and send them, at least until you trust a workflow completely.
2. **Approvals for anything that matters.** Deleting files, spending money, contacting customers or changing settings should always need your "yes".
3. **Nothing secret in chat.** Never paste passwords, bank details, BVN, NIN or card numbers into a conversation. API keys go into Hermes's settings, not into messages.

> **Stay safe:** AI models make mistakes and can sound confident while being wrong. Check facts, numbers and names before you rely on them, especially in anything you send to other people.

## Why "personal" matters

The same model can be a generic chatbot or a genuinely useful assistant. The difference is **context**: your role, your customers, your tone, your recurring tasks and your rules. This course is mostly about giving your agent that context in a safe, organised way.

> **Exercise:** In your `my-agent-notes` file, list three tasks you do every week that involve reading, writing or organising information. For each one, note whether a mistake would be harmless (a draft you will review) or costly (money, customers, deadlines). Start with the harmless ones.

Next, you will choose where your agent will run and which AI model it will use.
