import { siteUrl } from "@/lib/utils";

/** Example values for previews and test emails. Anything not listed shows as [name]. */
const SAMPLES: Record<string, string> = {
  name: "Ada",
  courseTitle: "Personal AI Agents Masterclass",
  amount: "₦20,000",
  reference: "HYX-20261214-EXAMPLE",
  title: "Week 3 live: build your first skill",
  startsAt: "Thu 17 Dec 2026, 7:00 pm WAT",
  platform: "Google Meet",
  description: "We build a SKILL.md together and test it.",
  assignmentTitle: "Week 1 assignment: Deploy and test",
  feedback: "Clear and complete. Nice work on the test log.",
  certificateId: "HYX-7K3M-9QPD",
  communityMessage: "Telegram is our official community for discussions and peer support.",
  telegramUrl: "https://t.me/example",
};

export function sampleVariables(variables: readonly string[]) {
  return Object.fromEntries(variables.map((key) => [key, SAMPLES[key] ?? (/url$/i.test(key) ? siteUrl("/dashboard") : `[${key}]`)]));
}
