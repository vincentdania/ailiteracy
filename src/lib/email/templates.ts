/**
 * Default email templates. Admins can override the subject, body and on/off
 * switch of each one from the dashboard; these defaults are used until then.
 * Bodies are light Markdown: paragraphs, **bold** and [links](url).
 * {{placeholders}} are filled from the variables passed when sending.
 */
export type EmailTemplateDefinition = {
  label: string;
  description: string;
  subject: string;
  body: string;
  variables: readonly string[];
  /** Account-security emails can never be switched off. */
  required?: boolean;
};

export const EMAIL_TEMPLATES = {
  verify_email: {
    label: "Verify email address",
    description: "Sent at sign-up so the student can confirm their address.",
    subject: "Confirm your email for Learn Hyrax",
    body: "Hi {{name}},\n\nWelcome to Learn Hyrax. Please confirm your email address to finish creating your account:\n\n[Confirm my email]({{verifyUrl}})\n\nThis link works for 1 hour. If you did not create an account, you can ignore this email.",
    variables: ["name", "verifyUrl"],
    required: true,
  },
  password_reset: {
    label: "Password reset",
    description: "Sent when someone asks to reset their password.",
    subject: "Reset your Learn Hyrax password",
    body: "Hi {{name}},\n\nWe received a request to reset your password. Choose a new one here:\n\n[Reset my password]({{resetUrl}})\n\nThis link works for 1 hour and can be used once. If you did not ask for this, you can ignore this email; your password stays the same.",
    variables: ["name", "resetUrl"],
    required: true,
  },
  welcome: {
    label: "Welcome",
    description: "Sent once the email address is confirmed.",
    subject: "Welcome to Learn Hyrax",
    body: "Hi {{name}},\n\nYour account is ready. The **{{courseTitle}}** shows you how to deploy, personalise and put your own AI agent to work.\n\n[Continue to enrolment]({{checkoutUrl}})",
    variables: ["name", "courseTitle", "checkoutUrl"],
  },
  payment_confirmation: {
    label: "Payment confirmation",
    description: "Sent after a payment is verified with Paystack.",
    subject: "Payment received: {{amount}}",
    body: "Hi {{name}},\n\nWe have received and verified your payment of **{{amount}}** for the {{courseTitle}}.\n\nPayment reference: {{reference}}\nDate: {{paidAt}}\n\nKeep this email as your receipt.",
    variables: ["name", "amount", "courseTitle", "reference", "paidAt"],
  },
  payment_failed: {
    label: "Payment not completed",
    description: "Sent when Paystack reports a failed payment.",
    subject: "Your payment did not go through",
    body: "Hi {{name}},\n\nYour payment for the {{courseTitle}} was not completed, and you have not been charged for it. You can try again from your dashboard at any time:\n\n[Try again]({{retryUrl}})\n\nPayment reference: {{reference}}",
    variables: ["name", "courseTitle", "retryUrl", "reference"],
  },
  enrolment: {
    label: "Course enrolment",
    description: "Sent when course access is activated.",
    subject: "You're in: {{courseTitle}}",
    body: "Hi {{name}},\n\nYour access to the **{{courseTitle}}** is active. Every lesson is open now. We recommend following the four-week pathway, but you can learn at your own pace.\n\n[Start learning]({{dashboardUrl}})",
    variables: ["name", "courseTitle", "dashboardUrl"],
  },
  telegram_invite: {
    label: "Telegram community invitation",
    description: "Sent with enrolment. Skipped when no Telegram link is set.",
    subject: "Join the Learn Hyrax community on Telegram",
    body: "Hi {{name}},\n\n{{communityMessage}}\n\n[Join the Telegram group]({{telegramUrl}})",
    variables: ["name", "communityMessage", "telegramUrl"],
  },
  live_class_upcoming: {
    label: "Upcoming live class",
    description: "Reminder before a published live class.",
    subject: "Live class: {{title}} on {{startsAt}}",
    body: "Hi {{name}},\n\nOur next live class is **{{title}}** on {{startsAt}} ({{platform}}).\n\n{{description}}\n\n[Join the class]({{joinUrl}})",
    variables: ["name", "title", "startsAt", "platform", "description", "joinUrl"],
  },
  recording_available: {
    label: "Recording available",
    description: "Sent when a live class recording is added.",
    subject: "Recording available: {{title}}",
    body: "Hi {{name}},\n\nThe recording of **{{title}}** is now available.\n\n[Watch the recording]({{recordingPageUrl}})",
    variables: ["name", "title", "recordingPageUrl"],
  },
  submission_received: {
    label: "Assignment submitted",
    description: "Confirms a submission was received.",
    subject: "We received your submission: {{assignmentTitle}}",
    body: "Hi {{name}},\n\nThanks for submitting **{{assignmentTitle}}**. The Hyrax team will review it and you will get an email when feedback is ready.\n\n[View your submission]({{submissionUrl}})",
    variables: ["name", "assignmentTitle", "submissionUrl"],
  },
  assignment_feedback: {
    label: "Assignment feedback",
    description: "Sent when an assignment is reviewed.",
    subject: "Feedback on {{assignmentTitle}}",
    body: "Hi {{name}},\n\nYour submission for **{{assignmentTitle}}** has been reviewed: **{{decision}}**.\n\n{{feedback}}\n\n[See the feedback]({{submissionUrl}})",
    variables: ["name", "assignmentTitle", "decision", "feedback", "submissionUrl"],
  },
  final_project_approved: {
    label: "Final project approved",
    description: "Sent when the final project passes review.",
    subject: "Your final project is approved",
    body: "Hi {{name}},\n\nCongratulations. Your final project for the {{courseTitle}} has been approved.\n\n{{feedback}}\n\n[Go to your dashboard]({{dashboardUrl}})",
    variables: ["name", "courseTitle", "feedback", "dashboardUrl"],
  },
  final_project_changes: {
    label: "Final project needs changes",
    description: "Sent when the final project is returned with feedback.",
    subject: "Your final project needs a few changes",
    body: "Hi {{name}},\n\nThanks for submitting your final project. It is not approved yet. Here is the feedback:\n\n{{feedback}}\n\nMake the changes and submit again.\n\n[Update my final project]({{submissionUrl}})",
    variables: ["name", "feedback", "submissionUrl"],
  },
  certificate_issued: {
    label: "Certificate issued",
    description: "Sent when a certificate is issued.",
    subject: "Your certificate is ready",
    body: "Hi {{name}},\n\nWell done on completing the **{{courseTitle}}**. Your certificate is ready to download.\n\nCertificate ID: {{certificateId}}\n\n[Download my certificate]({{certificateUrl}})\n\nAnyone can confirm it is genuine at {{verifyUrl}}",
    variables: ["name", "courseTitle", "certificateId", "certificateUrl", "verifyUrl"],
  },
} as const satisfies Record<string, EmailTemplateDefinition>;

export type EmailTemplateKey = keyof typeof EMAIL_TEMPLATES;

export function isEmailTemplateKey(value: string): value is EmailTemplateKey {
  return Object.hasOwn(EMAIL_TEMPLATES, value);
}
