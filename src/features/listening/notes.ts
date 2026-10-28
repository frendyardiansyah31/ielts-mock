// Pure helpers for Listening note completion. Blanks are written as {{id}}
// inside a bullet line, the same marker style Reading's summary completion uses.
// No database access here, so the rules can be tested with a plain script.

export type NoteSection = { heading: string; bullets: string[] };

export type NoteSegment =
  | { type: "text"; value: string }
  | { type: "blank"; blankId: string };

const BLANK_PATTERN = /\{\{(\w+)\}\}/g;

// Splits "Merchants used {{1}} to move goods" into text and blank pieces.
export function splitNoteLine(line: string): NoteSegment[] {
  const segments: NoteSegment[] = [];
  let lastIndex = 0;

  for (const match of line.matchAll(BLANK_PATTERN)) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", value: line.slice(lastIndex, match.index) });
    }

    segments.push({ type: "blank", blankId: match[1] });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < line.length) {
    segments.push({ type: "text", value: line.slice(lastIndex) });
  }

  return segments;
}

// True when a line has braces that are not part of a valid {{id}} marker,
// such as "{{ 1 }}", "{{}}" or an unclosed "{{1".
export function hasBrokenBlankMarker(line: string) {
  return /\{\{|\}\}/.test(line.replace(BLANK_PATTERN, ""));
}

// Blank ids in the order they appear in the notes. That order is the
// question order.
export function listBlankIds(sections: NoteSection[]): string[] {
  return sections.flatMap((section) =>
    section.bullets.flatMap((bullet) =>
      splitNoteLine(bullet).flatMap((segment) =>
        segment.type === "blank" ? [segment.blankId] : [],
      ),
    ),
  );
}

// Shows a stored line in a review: every blank becomes a gap.
export function maskBlanks(line: string) {
  return line.replace(BLANK_PATTERN, "____");
}

// Reads QuestionGroup.questionData of a note group defensively.
export function readNoteGroupData(questionData: unknown): {
  title: string;
  wordLimit: string;
  sections: NoteSection[];
} {
  const data =
    typeof questionData === "object" &&
    questionData !== null &&
    !Array.isArray(questionData)
      ? (questionData as Record<string, unknown>)
      : {};

  const sections = Array.isArray(data.sections)
    ? data.sections.flatMap((section): NoteSection[] => {
        if (typeof section !== "object" || section === null || Array.isArray(section)) {
          return [];
        }

        const { heading, bullets } = section as Record<string, unknown>;

        return [
          {
            heading: typeof heading === "string" ? heading : "",
            bullets: Array.isArray(bullets)
              ? bullets.filter((bullet): bullet is string => typeof bullet === "string")
              : [],
          },
        ];
      })
    : [];

  return {
    title: typeof data.title === "string" ? data.title : "",
    wordLimit: typeof data.wordLimit === "string" ? data.wordLimit : "",
    sections,
  };
}

// Reads Question.questionData of a note blank: the id used in the notes.
export function readBlankId(questionData: unknown): string {
  return typeof questionData === "object" &&
    questionData !== null &&
    !Array.isArray(questionData) &&
    typeof (questionData as Record<string, unknown>).blankId === "string"
    ? ((questionData as Record<string, unknown>).blankId as string)
    : "";
}
