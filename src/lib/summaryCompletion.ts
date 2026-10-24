export const SUMMARY_COMPLETION_TYPE = "summary_completion_box";
export const SUMMARY_COMPLETION_TEXT_TYPE = "summary_completion_text";
// Standalone typed-answer questions; graded like typed summary blanks.
export const SHORT_ANSWER_TYPE = "short_answer";
export const MATCHING_INFORMATION_TYPE = "matching_information";
export const SENTENCE_COMPLETION_TYPE = "sentence_completion";
// Marks the gap inside a sentence completion stem.
export const SENTENCE_BLANK = "____";

// Types answered by one typed string and graded by isTypedAnswerCorrect.
export function isTypedQuestionType(type: string) {
  return type === SHORT_ANSWER_TYPE || type === SENTENCE_COMPLETION_TYPE;
}

// Both summary types share the `{{n}}` template and blankId mapping.
export function isSummaryType(type: string) {
  return (
    type === SUMMARY_COMPLETION_TYPE || type === SUMMARY_COMPLETION_TEXT_TYPE
  );
}

export const MAX_TYPED_ANSWER_LENGTH = 200;

export function normalizeTypedAnswer(value: string) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

// Accepted answers for a typed blank: the main answer plus alternatives.
export function getAcceptedAnswers(questionData: unknown): string[] {
  if (typeof questionData !== "object" || questionData === null) {
    return [];
  }

  const { correctAnswer, alternativeAnswers } = questionData as Record<
    string,
    unknown
  >;

  return [
    correctAnswer,
    ...(Array.isArray(alternativeAnswers) ? alternativeAnswers : []),
  ].filter(
    (answer): answer is string =>
      typeof answer === "string" && answer.trim() !== "",
  );
}

export function isTypedAnswerCorrect(answer: string, questionData: unknown) {
  const normalized = normalizeTypedAnswer(answer);

  return (
    normalized !== "" &&
    getAcceptedAnswers(questionData).some(
      (accepted) => normalizeTypedAnswer(accepted) === normalized,
    )
  );
}

const BLANK_PATTERN = /\{\{(\w+)\}\}/g;

export type SummarySegment =
  { type: "text"; value: string } | { type: "blank"; blankId: string };

// Splits a summary template such as "A {{1}} grid" into text and blank parts.
export function splitSummaryTemplate(templateText: string): SummarySegment[] {
  const segments: SummarySegment[] = [];
  let lastIndex = 0;

  for (const match of templateText.matchAll(BLANK_PATTERN)) {
    if (match.index > lastIndex) {
      segments.push({
        type: "text",
        value: templateText.slice(lastIndex, match.index),
      });
    }

    segments.push({ type: "blank", blankId: match[1] });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < templateText.length) {
    segments.push({ type: "text", value: templateText.slice(lastIndex) });
  }

  return segments;
}

export function getSummaryBlankIds(templateText: string): string[] {
  return splitSummaryTemplate(templateText).flatMap((segment) =>
    segment.type === "blank" ? [segment.blankId] : [],
  );
}
