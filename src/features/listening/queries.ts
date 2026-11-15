import { prisma } from "@/lib/prisma";
import { LISTENING_MODULE } from "@/lib/examModules";
import { questionMarks, readAcceptedAnswers } from "./grading";
import {
  LISTENING_FORM_TYPE,
  LISTENING_MATCHING_TYPE,
  LISTENING_MS_TYPE,
  LISTENING_NOTE_TYPE,
  isTypedGroupType,
  readFormGroupData,
  readMatchingCorrectAnswer,
  readMatchingGroupData,
} from "./schemas";
import { maskBlanks, readNoteGroupData, splitNoteLine } from "./notes";

// What the candidate's browser receives. Options carry label and text only:
// no isCorrect, no questionData, no explanation.
export type ListeningExamQuestion = {
  id: number;
  number: number;
  // Last question number it covers. A "choose TWO" question covers two numbers.
  numberEnd: number;
  // Letters to choose for multiple select, otherwise null. Which letters are
  // correct is never sent.
  selectCount: number | null;
  text: string;
  options: { label: string; text: string }[];
};

// A piece of a note line: plain text, or a blank the candidate fills in.
export type ListeningNoteExamSegment =
  | { type: "text"; value: string }
  | { type: "blank"; questionId: number; number: number };

export type ListeningExamGroup = {
  id: number;
  instructions: string;
  // Set for form completion groups; each question's text is the field label.
  form: { title: string; wordLimit: string } | null;
  multiple: boolean;
  // Set for matching groups: the shared options are on each question.
  matching: { title: string; allowReuse: boolean } | null;
  // Set for note completion groups.
  note: {
    title: string;
    wordLimit: string;
    sections: { heading: string; lines: ListeningNoteExamSegment[][] }[];
  } | null;
  questions: ListeningExamQuestion[];
};

export type ListeningExamSection = {
  id: number;
  title: string;
  audioUrl: string;
  groups: ListeningExamGroup[];
};

export type ListeningExam = {
  attemptId: number;
  testName: string;
  expiresAt: string;
  candidateName: string;
  candidateId: string;
  sections: ListeningExamSection[];
};

// Returns null when the attempt is missing, belongs to another test,
// is not a Listening test, or is already submitted.
export async function getListeningExam(
  testId: number,
  attemptId: number,
): Promise<ListeningExam | null> {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    select: {
      id: true,
      testId: true,
      expiresAt: true,
      submittedAt: true,
      userId: true,
      user: { select: { name: true } },
      test: {
        select: {
          name: true,
          module: true,
          listeningSections: {
            orderBy: { sortOrder: "asc" },
            select: {
              id: true,
              title: true,
              audioUrl: true,
              questionGroups: {
                orderBy: { sortOrder: "asc" },
                select: {
                  id: true,
                  type: true,
                  instructions: true,
                  // Group data holds the form title and word limit only; the
                  // answer keys are on Question.questionData, which is not selected.
                  questionData: true,
                  questions: {
                    orderBy: { sortOrder: "asc" },
                    select: {
                      id: true,
                      questionText: true,
                      options: {
                        orderBy: { sortOrder: "asc" },
                        // isCorrect is read only to count the correct letters.
                        select: { label: true, optionText: true, isCorrect: true },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (
    !attempt ||
    attempt.testId !== testId ||
    attempt.test.module !== LISTENING_MODULE ||
    attempt.submittedAt
  ) {
    return null;
  }

  let nextNumber = 1;

  return {
    attemptId: attempt.id,
    testName: attempt.test.name,
    expiresAt: attempt.expiresAt.toISOString(),
    candidateName: attempt.user?.name ?? "Guest Candidate",
    candidateId: String(attempt.userId ?? attempt.id).padStart(6, "0"),
    sections: attempt.test.listeningSections.map((section) => ({
      id: section.id,
      title: section.title,
      audioUrl: section.audioUrl,
      groups: section.questionGroups.map((group) => {
        const form =
          group.type === LISTENING_FORM_TYPE
            ? readFormGroupData(group.questionData)
            : null;

        const multiple = group.type === LISTENING_MS_TYPE;
        const matching =
          group.type === LISTENING_MATCHING_TYPE
            ? readMatchingGroupData(group.questionData)
            : null;

        const questions = group.questions.map((question) => {
          const marks = questionMarks({ options: question.options, multiple });
          const number = nextNumber;

          nextNumber += marks;

          return {
            id: question.id,
            number,
            numberEnd: number + marks - 1,
            selectCount: multiple ? marks : null,
            text:
              group.type === LISTENING_NOTE_TYPE
                ? maskBlanks(question.questionText)
                : question.questionText,
            options: matching
              ? matching.options
              : question.options.map((option) => ({
                  label: option.label,
                  text: option.optionText,
                })),
          };
        });

        // Questions are stored in the order the blanks appear in the notes, so
        // the nth blank is the nth question. This avoids selecting the answer
        // keys just to read blank ids.
        let blankIndex = 0;
        const noteData =
          group.type === LISTENING_NOTE_TYPE
            ? readNoteGroupData(group.questionData)
            : null;

        return {
          id: group.id,
          instructions: group.instructions,
          form: form && { title: form.formTitle, wordLimit: form.wordLimit },
          multiple,
          matching: matching && {
            title: matching.optionsTitle,
            allowReuse: matching.allowReuse,
          },
          note: noteData && {
            title: noteData.title,
            wordLimit: noteData.wordLimit,
            sections: noteData.sections.map((section) => ({
              heading: section.heading,
              lines: section.bullets.map((bullet) =>
                splitNoteLine(bullet).map((segment): ListeningNoteExamSegment => {
                  if (segment.type === "text") {
                    return segment;
                  }

                  const question = questions[blankIndex++];

                  return question
                    ? { type: "blank", questionId: question.id, number: question.number }
                    : { type: "text", value: "____" };
                }),
              ),
            })),
          },
          questions,
        };
      }),
    })),
  };
}

export type ListeningReviewQuestion = {
  id: number;
  number: number;
  numberEnd: number;
  // Multiple select: marks earned out of marks available. Otherwise 1 or 0 of 1.
  marks: number;
  maxMarks: number;
  multiple: boolean;
  text: string;
  sectionTitle: string;
  options: { label: string; text: string; isCorrect: boolean }[];
  // Form completion fields: the main answer first, then alternatives.
  // Empty for multiple choice.
  acceptedAnswers: string[];
  answer: string | null;
  isCorrect: boolean;
  explanation: string | null;
};

export type ListeningResult = {
  testName: string;
  bookName: string;
  score: number;
  totalQuestions: number;
  bandScore: number | null;
  questions: ListeningReviewQuestion[];
};

// Answer keys are only loaded for a submitted attempt.
export async function getListeningResult(
  testId: number,
  attemptId: number,
): Promise<ListeningResult | null> {
  const attempt = await prisma.attempt.findUnique({
    where: { id: attemptId },
    include: {
      answers: true,
      test: {
        include: {
          book: true,
          listeningSections: {
            orderBy: { sortOrder: "asc" },
            include: {
              questionGroups: {
                orderBy: { sortOrder: "asc" },
                include: {
                  questions: {
                    orderBy: { sortOrder: "asc" },
                    include: { options: { orderBy: { sortOrder: "asc" } } },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (
    !attempt ||
    attempt.testId !== testId ||
    attempt.test.module !== LISTENING_MODULE ||
    !attempt.submittedAt
  ) {
    return null;
  }

  const answerByQuestionId = new Map(
    attempt.answers.map((answer) => [answer.questionId, answer]),
  );

  let nextNumber = 1;
  const questions: ListeningReviewQuestion[] = [];

  for (const section of attempt.test.listeningSections) {
    for (const group of section.questionGroups) {
      for (const question of group.questions) {
        const saved = answerByQuestionId.get(question.id);
        const multiple = group.type === LISTENING_MS_TYPE;
        const matchingOptions =
          group.type === LISTENING_MATCHING_TYPE
            ? readMatchingGroupData(group.questionData).options
            : null;
        const matchingAnswer = readMatchingCorrectAnswer(question.questionData);
        const maxMarks = questionMarks({ options: question.options, multiple });
        const number = nextNumber;
        const answer = typeof saved?.answer === "string" ? saved.answer : null;
        const picked = multiple && answer ? answer.split(",") : [];

        nextNumber += maxMarks;

        questions.push({
          id: question.id,
          number,
          numberEnd: number + maxMarks - 1,
          multiple,
          maxMarks,
          marks: multiple
            ? question.options.filter(
                (option) => option.isCorrect && picked.includes(option.label),
              ).length
            : saved?.isCorrect === true
              ? 1
              : 0,
          // A note blank is stored as its whole bullet; show the gap as ____.
          text:
            group.type === LISTENING_NOTE_TYPE
              ? maskBlanks(question.questionText)
              : question.questionText,
          sectionTitle: section.title,
          options: matchingOptions
            ? matchingOptions.map((option) => ({
                label: option.label,
                text: option.text,
                isCorrect: option.label === matchingAnswer,
              }))
            : question.options.map((option) => ({
                label: option.label,
                text: option.optionText,
                isCorrect: option.isCorrect,
              })),
          acceptedAnswers: isTypedGroupType(group.type)
            ? readAcceptedAnswers(question.questionData)
            : [],
          answer,
          isCorrect: saved?.isCorrect === true,
          explanation: question.explanation,
        });
      }
    }
  }

  return {
    testName: attempt.test.name,
    bookName: attempt.test.book.name,
    score: attempt.score ?? 0,
    totalQuestions: attempt.totalQuestions ?? questions.length,
    bandScore: attempt.bandScore,
    questions,
  };
}
