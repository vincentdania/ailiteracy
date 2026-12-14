import type { SuggestionStatus, SuggestionType } from "@prisma/client";

export const SUGGESTION_TYPES: { value: SuggestionType; label: string; hint: string }[] = [
  { value: "TOPIC", label: "Topic for a live class", hint: "Something you'd like covered in a live class." },
  { value: "DEMO_REQUEST", label: "Demo request", hint: "A workflow or skill you'd like to see built live." },
  { value: "QUESTION", label: "Question", hint: "A question others may have too." },
  { value: "DIFFICULTY", label: "Something is hard", hint: "A lesson or step you got stuck on." },
  { value: "FEEDBACK", label: "Private feedback", hint: "Feedback about the course. Only you and the Hyrax team can see it." },
];

export const TYPE_LABEL = Object.fromEntries(SUGGESTION_TYPES.map((type) => [type.value, type.label])) as Record<SuggestionType, string>;

export const STATUS_LABEL: Record<SuggestionStatus, { label: string; tone: "neutral" | "accent" | "success" | "warning" }> = {
  NEW: { label: "New", tone: "neutral" },
  REVIEWED: { label: "Seen by the team", tone: "warning" },
  PLANNED: { label: "Planned", tone: "accent" },
  ADDRESSED: { label: "Answered", tone: "success" },
};

/** Course feedback is private between the student and staff; everything else is shared with classmates. */
export function isPublicType(type: SuggestionType) {
  return type !== "FEEDBACK";
}
