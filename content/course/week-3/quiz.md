---
slug: week-3-quiz
title: "Week 3 quiz: Skills"
passPercent: 70
maxAttempts: 3
questions:
  - prompt: What is a skill in Hermes Agent?
    options:
      - text: A paid add-on you must buy from Nous Research
      - text: A folder with a SKILL.md file that tells the agent when and how to do a particular task
        correct: true
      - text: A setting in config.yaml that makes the model smarter
      - text: Another name for the AI model
    explanation: Skills are plain-text procedures with a short header, optionally with references, templates and scripts.
  - prompt: How does Hermes usually decide which skill to use?
    options:
      - text: It loads every skill in full into every conversation
      - text: It picks one at random
      - text: It reads each skill's short description and loads the full skill only when the task matches
        correct: true
      - text: You must always type the skill's slash command
    explanation: Hermes shows the model a short list of names and descriptions, then loads the full SKILL.md when needed. You can also call a skill directly with /skill-name.
  - prompt: Which description is better for a skill?
    options:
      - text: "\"A powerful, comprehensive solution for all your communication needs.\""
      - text: "\"Draft polite reminders for unpaid invoices.\""
        correct: true
      - text: "\"Skill number 4\""
      - text: "\"Use this skill whenever you want to.\""
    explanation: A good description says what the user asks for in plain words, in 60 characters or fewer, without marketing words.
  - prompt: Your skill folder is called invoice-reminder but the header says name invoice-reminders. What happens?
    options:
      - text: Nothing, they do not need to match
      - text: Hermes's checker reports an error, because the name must match the folder exactly
        correct: true
      - text: Hermes renames the folder automatically
      - text: The skill becomes a bundled skill
    explanation: The skill's name must be identical to its folder name.
  - prompt: Where should your price list for a customer-reply skill go?
    options:
      - text: In the skill's description
      - text: In SOUL.md
      - text: In a references file inside the skill folder, such as references/business-facts.md
        correct: true
      - text: In the .env file
    explanation: Keeping changing facts in reference files means you update prices without touching the procedure.
  - prompt: A community skill's security scan shows "caution". What should you do?
    options:
      - text: Install it with --force without reading it
      - text: Read the findings and the skill itself, and only install if you understand and accept what was flagged
        correct: true
      - text: Paste your API key into it to make it trusted
      - text: Nothing, caution means it is safe
    explanation: Caution findings need your judgement. A dangerous verdict is blocked completely, and a clean scan still does not prove a skill is safe.
  - prompt: Which setting makes the agent's own skill changes wait for your approval?
    options:
      - text: skills.write_approval
        correct: true
      - text: approvals.mode off
      - text: memory.write_approval
      - text: /yolo
    explanation: With skills.write_approval on, use /skills pending, /skills diff, /skills approve and /skills reject.
  - prompt: A skill needs an API key. Where should the key go?
    options:
      - text: Written into the SKILL.md body so the skill can read it
      - text: In a references file
      - text: Declared under required_environment_variables, so Hermes stores it in .env
        correct: true
      - text: In the skill's description
    explanation: Skill files are sent to the model and may be shared. Keys belong in .env, never in the skill.
---
Eight questions on what skills are, the SKILL.md format, installing skills safely and maintaining your library. You need 70% to pass and have three attempts.
