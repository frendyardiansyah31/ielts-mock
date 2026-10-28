// Plain script, like src/lib/passageParser.test.ts. Run: npx tsx src/features/listening/listening.test.ts
import assert from "node:assert/strict";
import { gradeListeningAnswers } from "./grading";
import { calculateListeningBandScore } from "./scoring";
import {
  ListeningSectionInputSchema,
  validateListeningMcGroup,
} from "./schemas";

let passed = 0;

function test(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const questions = [
  {
    id: 1,
    options: [
      { label: "A", isCorrect: false },
      { label: "B", isCorrect: true },
      { label: "C", isCorrect: false },
    ],
  },
  {
    id: 2,
    options: [
      { label: "A", isCorrect: true },
      { label: "B", isCorrect: false },
    ],
  },
];

test("correct answer is graded correct", () => {
  const result = gradeListeningAnswers(questions, [{ questionId: 1, answer: "B" }]);
  assert.equal(result.correctCount, 1);
  assert.equal(result.graded[0].isCorrect, true);
});

test("incorrect answer is graded incorrect", () => {
  const result = gradeListeningAnswers(questions, [{ questionId: 1, answer: "A" }]);
  assert.equal(result.correctCount, 0);
  assert.equal(result.graded[0].isCorrect, false);
});

test("blank answer is not stored and counts toward the total", () => {
  const result = gradeListeningAnswers(questions, [
    { questionId: 1, answer: "" },
    { questionId: 2, answer: "A" },
  ]);
  assert.equal(result.graded.length, 1);
  assert.equal(result.correctCount, 1);
  assert.equal(result.totalQuestions, 2);
});

test("unanswered questions count as incorrect", () => {
  const result = gradeListeningAnswers(questions, []);
  assert.equal(result.correctCount, 0);
  assert.equal(result.totalQuestions, 2);
});

test("answer that is not an option label is rejected", () => {
  assert.throws(
    () => gradeListeningAnswers(questions, [{ questionId: 1, answer: "Z" }]),
    /Invalid option/,
  );
});

test("question from another test is rejected", () => {
  assert.throws(
    () => gradeListeningAnswers(questions, [{ questionId: 99, answer: "A" }]),
    /Invalid question/,
  );
});

test("band score needs 40 questions", () => {
  assert.equal(calculateListeningBandScore(30, 39), null);
  assert.equal(calculateListeningBandScore(40, 40), 9.0);
  assert.equal(calculateListeningBandScore(32, 40), 7.5);
  assert.equal(calculateListeningBandScore(0, 40), 1.0);
});

const validGroup = {
  instructions: "Choose the correct letter, A, B or C.",
  sortOrder: 1,
  questions: [
    {
      questionText: "What does the speaker book?",
      options: [
        { label: "A", text: "A room" },
        { label: "B", text: "A table" },
      ],
      correctAnswer: "B",
    },
  ],
};

test("valid group passes", () => {
  assert.equal(validateListeningMcGroup(validGroup).error, null);
});

test("group without questions is rejected", () => {
  assert.ok(validateListeningMcGroup({ ...validGroup, questions: [] }).error);
});

test("empty instructions are rejected", () => {
  assert.ok(validateListeningMcGroup({ ...validGroup, instructions: " " }).error);
});

test("single option is rejected", () => {
  const group = {
    ...validGroup,
    questions: [
      { ...validGroup.questions[0], options: [{ label: "A", text: "Only" }], correctAnswer: "A" },
    ],
  };
  assert.match(validateListeningMcGroup(group).error ?? "", /^Question 1 needs at least 2 options/);
});

test("empty option text is rejected", () => {
  const group = {
    ...validGroup,
    questions: [
      {
        ...validGroup.questions[0],
        options: [
          { label: "A", text: "" },
          { label: "B", text: "Table" },
        ],
      },
    ],
  };
  assert.ok(validateListeningMcGroup(group).error);
});

test("duplicate option labels are rejected", () => {
  const group = {
    ...validGroup,
    questions: [
      {
        ...validGroup.questions[0],
        options: [
          { label: "A", text: "Room" },
          { label: "A", text: "Table" },
        ],
        correctAnswer: "A",
      },
    ],
  };
  assert.match(validateListeningMcGroup(group).error ?? "", /duplicate option labels/);
});

test("correct answer outside the options is rejected", () => {
  const group = {
    ...validGroup,
    questions: [{ ...validGroup.questions[0], correctAnswer: "D" }],
  };
  assert.match(validateListeningMcGroup(group).error ?? "", /not in its options/);
});

test("missing correct answer is rejected", () => {
  const group = {
    ...validGroup,
    questions: [{ ...validGroup.questions[0], correctAnswer: "" }],
  };
  assert.ok(validateListeningMcGroup(group).error);
});

const validSection = {
  title: "Section 1",
  audioUrl: "https://cdn.example.com/s1.mp3",
  audioDurationSeconds: 600,
  sortOrder: 1,
};

test("valid section passes, relative audio path allowed", () => {
  assert.ok(ListeningSectionInputSchema.safeParse(validSection).success);
  assert.ok(
    ListeningSectionInputSchema.safeParse({ ...validSection, audioUrl: "/audio/s1.mp3" }).success,
  );
  assert.ok(
    ListeningSectionInputSchema.safeParse({ ...validSection, audioDurationSeconds: null }).success,
  );
});

test("section with bad audio URL or empty title is rejected", () => {
  for (const audioUrl of ["", "javascript:alert(1)", "//evil.example/a.mp3", "s1.mp3"]) {
    assert.equal(
      ListeningSectionInputSchema.safeParse({ ...validSection, audioUrl }).success,
      false,
      audioUrl,
    );
  }
  assert.equal(
    ListeningSectionInputSchema.safeParse({ ...validSection, title: " " }).success,
    false,
  );
});

console.log(`\n${passed} passed`);
