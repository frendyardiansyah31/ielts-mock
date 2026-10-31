// Plain script, like src/lib/passageParser.test.ts. Run: npx tsx src/features/listening/listening.test.ts
import assert from "node:assert/strict";
import {
  gradeListeningAnswers,
  normalizeTypedAnswer,
  questionMarks,
  readAcceptedAnswers,
} from "./grading";
import {
  hasBrokenBlankMarker,
  listBlankIds,
  maskBlanks,
  readBlankId,
  readNoteGroupData,
  splitNoteLine,
} from "./notes";
import { calculateListeningBandScore } from "./scoring";
import {
  ListeningSectionInputSchema,
  isTypedGroupType,
  letterCountWord,
  readFormGroupData,
  readMatchingCorrectAnswer,
  readMatchingGroupData,
  validateListeningFormGroup,
  validateListeningMatchingGroup,
  validateListeningMcGroup,
  validateListeningMsGroup,
  validateListeningNoteGroup,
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

// ---- Form completion ----

const typedQuestions = [
  { id: 10, options: [], acceptedAnswers: ["John Smith", "J. Smith"] },
  { id: 11, options: [], acceptedAnswers: ["AX-8821"] },
  { id: 12, options: [], acceptedAnswers: ["double room", "double"] },
];

test("typed answer matches ignoring case and extra spaces", () => {
  const result = gradeListeningAnswers(typedQuestions, [
    { questionId: 10, answer: "  john   SMITH " },
  ]);
  assert.equal(result.correctCount, 1);
  assert.equal(result.graded[0].isCorrect, true);
  assert.equal(result.graded[0].answer, "john   SMITH");
});

test("typed answer matches an alternative", () => {
  const result = gradeListeningAnswers(typedQuestions, [
    { questionId: 12, answer: "Double" },
  ]);
  assert.equal(result.correctCount, 1);
});

test("each blank is graded independently", () => {
  const result = gradeListeningAnswers(typedQuestions, [
    { questionId: 10, answer: "John Smith" },
    { questionId: 11, answer: "AX8821" },
    { questionId: 12, answer: "single" },
  ]);
  assert.deepEqual(
    result.graded.map((answer) => answer.isCorrect),
    [true, false, false],
  );
  assert.equal(result.correctCount, 1);
  assert.equal(result.totalQuestions, 3);
});

test("punctuation and hyphens are not stripped", () => {
  assert.equal(normalizeTypedAnswer(" AX-8821 "), "ax-8821");
  const result = gradeListeningAnswers(typedQuestions, [
    { questionId: 11, answer: "ax 8821" },
  ]);
  assert.equal(result.correctCount, 0);
});

test("a partial answer is not accepted", () => {
  const result = gradeListeningAnswers(typedQuestions, [
    { questionId: 10, answer: "Smith" },
  ]);
  assert.equal(result.correctCount, 0);
});

test("blank or whitespace typed answer is not stored and counts as incorrect", () => {
  const result = gradeListeningAnswers(typedQuestions, [
    { questionId: 10, answer: "" },
    { questionId: 11, answer: "   " },
  ]);
  assert.equal(result.graded.length, 0);
  assert.equal(result.correctCount, 0);
  assert.equal(result.totalQuestions, 3);
});

test("over-long typed answer is rejected", () => {
  assert.throws(
    () =>
      gradeListeningAnswers(typedQuestions, [
        { questionId: 10, answer: "a".repeat(201) },
      ]),
    /too long/,
  );
});

test("typed answer for a question of another test is rejected", () => {
  assert.throws(
    () => gradeListeningAnswers(typedQuestions, [{ questionId: 99, answer: "x" }]),
    /Invalid question/,
  );
});

test("choice and typed questions can be graded together", () => {
  const result = gradeListeningAnswers(
    [...questions, ...typedQuestions],
    [
      { questionId: 1, answer: "B" },
      { questionId: 10, answer: "j. smith" },
    ],
  );
  assert.equal(result.correctCount, 2);
  assert.equal(result.totalQuestions, 5);
});

test("readAcceptedAnswers reads questionData defensively", () => {
  assert.deepEqual(
    readAcceptedAnswers({ correctAnswer: "a", alternativeAnswers: ["b", "", 3] }),
    ["a", "b"],
  );
  assert.deepEqual(readAcceptedAnswers(null), []);
  assert.deepEqual(readAcceptedAnswers([]), []);
  assert.deepEqual(readAcceptedAnswers("x"), []);
  assert.deepEqual(readAcceptedAnswers({ alternativeAnswers: "b" }), []);
});

const validForm = {
  instructions: "Complete the form below.",
  formTitle: "Accommodation enquiry form",
  wordLimit: "NO MORE THAN TWO WORDS AND/OR A NUMBER",
  sortOrder: 1,
  fields: [
    { fieldLabel: "Customer name", correctAnswer: "John Smith", alternativeAnswers: ["J. Smith"] },
    { fieldLabel: "Room type", correctAnswer: "double room", alternativeAnswers: [] },
  ],
};

test("valid form passes", () => {
  assert.equal(validateListeningFormGroup(validForm).error, null);
});

test("form without fields is rejected", () => {
  assert.ok(validateListeningFormGroup({ ...validForm, fields: [] }).error);
});

test("form without title or word limit is rejected", () => {
  assert.ok(validateListeningFormGroup({ ...validForm, formTitle: " " }).error);
  assert.ok(validateListeningFormGroup({ ...validForm, wordLimit: "" }).error);
});

test("field without label or answer is rejected, with its number", () => {
  const noLabel = {
    ...validForm,
    fields: [validForm.fields[0], { ...validForm.fields[1], fieldLabel: " " }],
  };
  assert.match(validateListeningFormGroup(noLabel).error ?? "", /^Field 2 needs a field label/);

  const noAnswer = {
    ...validForm,
    fields: [{ ...validForm.fields[0], correctAnswer: "  " }],
  };
  assert.match(validateListeningFormGroup(noAnswer).error ?? "", /^Field 1 needs a correct answer/);
});

test("over-long answers and too many alternatives are rejected", () => {
  const long = {
    ...validForm,
    fields: [{ ...validForm.fields[0], correctAnswer: "a".repeat(201) }],
  };
  assert.match(validateListeningFormGroup(long).error ?? "", /at most 200 characters/);

  const many = {
    ...validForm,
    fields: [
      {
        ...validForm.fields[0],
        alternativeAnswers: Array.from({ length: 11 }, (_, index) => `alt ${index}`),
      },
    ],
  };
  assert.match(validateListeningFormGroup(many).error ?? "", /at most 10 alternative/);
});

test("alternatives are cleaned: blanks, repeats and the main answer removed", () => {
  const result = validateListeningFormGroup({
    ...validForm,
    fields: [
      {
        fieldLabel: "Name",
        correctAnswer: "John Smith",
        alternativeAnswers: [" Smith ", "", "smith", "JOHN  smith", "J. Smith"],
      },
    ],
  });
  assert.equal(result.error, null);
  assert.deepEqual(result.data?.fields[0].alternativeAnswers, ["Smith", "J. Smith"]);
});

test("readFormGroupData falls back for missing data", () => {
  assert.deepEqual(readFormGroupData({ formTitle: "T", wordLimit: "ONE WORD" }), {
    formTitle: "T",
    wordLimit: "ONE WORD",
  });
  assert.equal(readFormGroupData(null).formTitle, "");
  assert.match(readFormGroupData([]).wordLimit, /TWO WORDS/);
});

// ---- Multiple select ----

const msOptions = (correct: string[], labels = ["A", "B", "C", "D", "E"]) =>
  labels.map((label) => ({ label, isCorrect: correct.includes(label) }));

const msQuestions = [
  { id: 20, multiple: true, options: msOptions(["A", "C"]) }, // choose TWO
  { id: 21, multiple: true, options: msOptions(["B", "D", "E"]) }, // choose THREE
];

test("multiple select is worth one mark per correct letter", () => {
  assert.equal(questionMarks(msQuestions[0]), 2);
  assert.equal(questionMarks(msQuestions[1]), 3);
  assert.equal(questionMarks({ options: msOptions(["A"]) }), 1);
  assert.equal(gradeListeningAnswers(msQuestions, []).totalQuestions, 5);
});

test("choose TWO: both correct earns 2 marks, in any order", () => {
  for (const answer of ["A,C", "C,A"]) {
    const result = gradeListeningAnswers(msQuestions, [{ questionId: 20, answer }]);
    assert.equal(result.correctCount, 2, answer);
    assert.equal(result.graded[0].isCorrect, true);
    assert.equal(result.graded[0].marks, 2);
    assert.equal(result.graded[0].answer, "A,C");
  }
});

test("choose TWO: one correct and one wrong earns 1 mark", () => {
  const result = gradeListeningAnswers(msQuestions, [{ questionId: 20, answer: "A,B" }]);
  assert.equal(result.correctCount, 1);
  assert.equal(result.graded[0].isCorrect, false);
  assert.equal(result.graded[0].marks, 1);
});

test("choose TWO: both wrong earns 0, one letter only is allowed", () => {
  assert.equal(
    gradeListeningAnswers(msQuestions, [{ questionId: 20, answer: "B,D" }]).correctCount,
    0,
  );
  assert.equal(
    gradeListeningAnswers(msQuestions, [{ questionId: 20, answer: "C" }]).correctCount,
    1,
  );
});

test("choose THREE: 3, 2 and 1 correct letters earn 3, 2 and 1 marks", () => {
  const marks = (answer: string) =>
    gradeListeningAnswers(msQuestions, [{ questionId: 21, answer }]).correctCount;
  assert.equal(marks("E,B,D"), 3);
  assert.equal(marks("B,D,A"), 2);
  assert.equal(marks("B,A,C"), 1);
});

test("multiple select: too many, repeated or unknown letters are rejected", () => {
  assert.throws(
    () => gradeListeningAnswers(msQuestions, [{ questionId: 20, answer: "A,B,C" }]),
    /Too many/,
  );
  assert.throws(
    () => gradeListeningAnswers(msQuestions, [{ questionId: 21, answer: "B,B,D,E" }]),
    /Duplicate/,
  );
  assert.throws(
    () => gradeListeningAnswers(msQuestions, [{ questionId: 20, answer: "A,Z" }]),
    /Invalid option/,
  );
  assert.throws(
    () => gradeListeningAnswers(msQuestions, [{ questionId: 20, answer: "A," }]),
    /Invalid option/,
  );
});

test("multiple select: blank answer is unanswered and marks still count in the total", () => {
  const result = gradeListeningAnswers(msQuestions, [{ questionId: 20, answer: "" }]);
  assert.equal(result.graded.length, 0);
  assert.equal(result.correctCount, 0);
  assert.equal(result.totalQuestions, 5);
});

test("multiple select mixes with choice and typed questions in one total", () => {
  const result = gradeListeningAnswers(
    [...questions, ...typedQuestions, ...msQuestions],
    [
      { questionId: 1, answer: "B" },
      { questionId: 10, answer: "john smith" },
      { questionId: 20, answer: "A,C" },
      { questionId: 21, answer: "B,A" },
    ],
  );
  assert.equal(result.correctCount, 1 + 1 + 2 + 1);
  assert.equal(result.totalQuestions, 2 + 3 + 5);
});

const validMs = {
  instructions: "Choose TWO letters, A-E.",
  sortOrder: 1,
  questions: [
    {
      questionText: "Which TWO claims does the speaker make?",
      options: ["A", "B", "C", "D", "E"].map((label) => ({ label, text: `Option ${label}` })),
      correctAnswers: ["A", "C"],
    },
  ],
};

test("valid multiple select passes, with two or three correct answers", () => {
  assert.equal(validateListeningMsGroup(validMs).error, null);
  const three = {
    ...validMs,
    questions: [{ ...validMs.questions[0], correctAnswers: ["A", "C", "E"] }],
  };
  assert.equal(validateListeningMsGroup(three).error, null);
});

test("multiple select: fewer than two correct answers is rejected", () => {
  for (const correctAnswers of [[], ["A"]]) {
    const group = { ...validMs, questions: [{ ...validMs.questions[0], correctAnswers }] };
    assert.match(validateListeningMsGroup(group).error ?? "", /^Question 1 needs at least 2 correct/);
  }
});

test("multiple select: every option correct is rejected", () => {
  const group = {
    ...validMs,
    questions: [{ ...validMs.questions[0], correctAnswers: ["A", "B", "C", "D", "E"] }],
  };
  assert.match(validateListeningMsGroup(group).error ?? "", /at least one incorrect option/);
});

test("multiple select: unknown or repeated correct answer is rejected", () => {
  const unknown = {
    ...validMs,
    questions: [{ ...validMs.questions[0], correctAnswers: ["A", "Z"] }],
  };
  assert.match(validateListeningMsGroup(unknown).error ?? "", /not in its options/);
  const repeated = {
    ...validMs,
    questions: [{ ...validMs.questions[0], correctAnswers: ["A", "A"] }],
  };
  assert.match(validateListeningMsGroup(repeated).error ?? "", /repeated correct answer/);
});

test("multiple select: option count limits and duplicate labels are rejected", () => {
  const two = {
    ...validMs,
    questions: [
      {
        ...validMs.questions[0],
        options: validMs.questions[0].options.slice(0, 2),
        correctAnswers: ["A", "B"],
      },
    ],
  };
  assert.ok(validateListeningMsGroup(two).error);

  const duplicate = {
    ...validMs,
    questions: [
      {
        ...validMs.questions[0],
        options: ["A", "A", "C", "D"].map((label) => ({ label, text: "x" })),
      },
    ],
  };
  assert.match(validateListeningMsGroup(duplicate).error ?? "", /duplicate option labels/);
});

test("letterCountWord names small counts", () => {
  assert.equal(letterCountWord(2), "TWO");
  assert.equal(letterCountWord(3), "THREE");
  assert.equal(letterCountWord(9), "9");
});

// ---- Note completion ----

test("splitNoteLine splits text and blanks, including several in one line", () => {
  assert.deepEqual(splitNoteLine("Merchants used {{1}} to move goods"), [
    { type: "text", value: "Merchants used " },
    { type: "blank", blankId: "1" },
    { type: "text", value: " to move goods" },
  ]);
  assert.deepEqual(splitNoteLine("{{1}}{{2}}"), [
    { type: "blank", blankId: "1" },
    { type: "blank", blankId: "2" },
  ]);
  assert.deepEqual(splitNoteLine("from {{a}} to {{b}}."), [
    { type: "text", value: "from " },
    { type: "blank", blankId: "a" },
    { type: "text", value: " to " },
    { type: "blank", blankId: "b" },
    { type: "text", value: "." },
  ]);
  assert.deepEqual(splitNoteLine("no blanks here"), [
    { type: "text", value: "no blanks here" },
  ]);
  assert.deepEqual(splitNoteLine(""), []);
});

test("hasBrokenBlankMarker finds bad markers and accepts good ones", () => {
  for (const line of ["{{ 1 }}", "{{}}", "open {{1", "close 1}}", "{{1}} and {{"]) {
    assert.equal(hasBrokenBlankMarker(line), true, line);
  }
  for (const line of ["{{1}}", "plain [1] text", "a {{x_2}} b"]) {
    assert.equal(hasBrokenBlankMarker(line), false, line);
  }
});

test("listBlankIds follows reading order across sections", () => {
  assert.deepEqual(
    listBlankIds([
      { heading: "A", bullets: ["x {{2}} y", "z"] },
      { heading: "B", bullets: ["{{1}} and {{3}}"] },
    ]),
    ["2", "1", "3"],
  );
});

test("maskBlanks shows every blank as a gap", () => {
  assert.equal(maskBlanks("from {{1}} to {{2}}"), "from ____ to ____");
});

test("readNoteGroupData and readBlankId read stored data defensively", () => {
  assert.deepEqual(
    readNoteGroupData({
      title: "T",
      wordLimit: "ONE WORD",
      sections: [{ heading: "H", bullets: ["a", 3, "b"] }, "bad", null],
    }),
    { title: "T", wordLimit: "ONE WORD", sections: [{ heading: "H", bullets: ["a", "b"] }] },
  );
  assert.deepEqual(readNoteGroupData(null), { title: "", wordLimit: "", sections: [] });
  assert.equal(readBlankId({ blankId: "7" }), "7");
  assert.equal(readBlankId({ blankId: 7 }), "");
  assert.equal(readBlankId([]), "");
});

const validNote = {
  instructions: "Complete the notes below.",
  title: "THE EARLY RIVER CIVILIZATION",
  wordLimit: "NO MORE THAN TWO WORDS AND/OR A NUMBER",
  sortOrder: 1,
  sections: [
    {
      heading: "Trade and Transport",
      bullets: ["Settlements grew rapidly.", "Merchants relied on {{1}} to move goods.", ""],
    },
    {
      heading: "",
      bullets: ["Specialized {{2}} units monitored squares, with {{3}} nearby."],
    },
  ],
  answers: [
    { blankId: "1", correctAnswer: "waterways", alternativeAnswers: ["local rivers", "Waterways", ""] },
    { blankId: "2", correctAnswer: "armed guards", alternativeAnswers: [], explanation: "Paragraph B" },
    { blankId: "3", correctAnswer: "12", alternativeAnswers: [] },
  ],
};

test("valid note passes; blanks follow the notes, not the answer order", () => {
  const reordered = { ...validNote, answers: [...validNote.answers].reverse() };
  const result = validateListeningNoteGroup(reordered);
  assert.equal(result.error, null);
  assert.deepEqual(
    result.data?.blanks.map((blank) => blank.blankId),
    ["1", "2", "3"],
  );
  assert.equal(result.data?.blanks[0].line, "Merchants relied on {{1}} to move goods.");
  assert.equal(result.data?.blanks[2].line, result.data?.blanks[1].line);
  assert.deepEqual(result.data?.blanks[0].alternativeAnswers, ["local rivers"]);
  assert.deepEqual(result.data?.sections[0].bullets.length, 2, "empty bullet lines are dropped");
});

test("note without blanks is rejected", () => {
  const note = {
    ...validNote,
    sections: [{ heading: "H", bullets: ["no blanks"] }],
    answers: [],
  };
  assert.match(validateListeningNoteGroup(note).error ?? "", /at least one blank/);
});

test("blank without an answer, or answer without a blank, is rejected", () => {
  const noAnswer = { ...validNote, answers: validNote.answers.slice(0, 2) };
  assert.match(validateListeningNoteGroup(noAnswer).error ?? "", /Blank \{\{3\}\} has no answer/);

  const extra = {
    ...validNote,
    answers: [...validNote.answers, { blankId: "9", correctAnswer: "x", alternativeAnswers: [] }],
  };
  assert.match(validateListeningNoteGroup(extra).error ?? "", /answer for \{\{9\}\} has no matching blank/);
});

test("answer with empty correct answer is rejected, with its number", () => {
  const note = {
    ...validNote,
    answers: [validNote.answers[0], { ...validNote.answers[1], correctAnswer: " " }, validNote.answers[2]],
  };
  assert.match(validateListeningNoteGroup(note).error ?? "", /^Blank 2 needs a correct answer/);
});

test("duplicate blank ids and broken markers are rejected", () => {
  const duplicate = {
    ...validNote,
    sections: [{ heading: "H", bullets: ["a {{1}}", "b {{1}}"] }],
    answers: [validNote.answers[0]],
  };
  assert.match(validateListeningNoteGroup(duplicate).error ?? "", /\{\{1\}\} is used more than once/);

  const broken = {
    ...validNote,
    sections: [{ heading: "H", bullets: ["a {{ 1 }}", "b {{1}}"] }],
    answers: [validNote.answers[0]],
  };
  assert.match(validateListeningNoteGroup(broken).error ?? "", /broken blank marker/);
});

test("note limits: sections, empty section, blanks, title and word limit", () => {
  assert.ok(validateListeningNoteGroup({ ...validNote, sections: [] }).error);
  assert.ok(validateListeningNoteGroup({ ...validNote, title: " " }).error);
  assert.ok(validateListeningNoteGroup({ ...validNote, wordLimit: "" }).error);

  const empty = { ...validNote, sections: [...validNote.sections, { heading: "H", bullets: ["", " "] }] };
  assert.match(validateListeningNoteGroup(empty).error ?? "", /Section 3 needs at least one bullet/);

  const ids = Array.from({ length: 41 }, (_, index) => String(index + 1));
  const many = {
    ...validNote,
    sections: [{ heading: "H", bullets: ids.map((id) => `x {{${id}}}`) }],
    answers: ids.map((id) => ({ blankId: id, correctAnswer: "a", alternativeAnswers: [] })),
  };
  assert.match(validateListeningNoteGroup(many).error ?? "", /at most 40 blanks/);
});

test("note and form groups are both typed; other groups are not", () => {
  assert.equal(isTypedGroupType("listening_note_completion"), true);
  assert.equal(isTypedGroupType("listening_form_completion"), true);
  assert.equal(isTypedGroupType("multiple_choice"), false);
  assert.equal(isTypedGroupType("multiple_select"), false);
});

test("note blanks are graded as typed answers", () => {
  const noteQuestions = [
    { id: 30, options: [], acceptedAnswers: ["waterways", "local rivers"] },
    { id: 31, options: [], acceptedAnswers: ["armed guards"] },
  ];
  const result = gradeListeningAnswers(noteQuestions, [
    { questionId: 30, answer: " Local   Rivers " },
    { questionId: 31, answer: "guards" },
  ]);
  assert.equal(result.correctCount, 1);
  assert.deepEqual(result.graded.map((answer) => answer.isCorrect), [true, false]);
});

const validMatching = {
  instructions: "Choose the correct letter next to each question.",
  optionsTitle: "Facilities",
  allowReuse: false,
  sortOrder: 1,
  options: [
    { label: "A", text: "Sports centre" },
    { label: "B", text: "Library" },
    { label: "C", text: "Student cafe" },
  ],
  items: [
    { text: "James", correctAnswer: "B" },
    { text: "Sarah", correctAnswer: "A" },
  ],
};

test("matching group: valid input passes", () => {
  const result = validateListeningMatchingGroup(validMatching);
  assert.equal(result.error, null);
  assert.equal(result.data?.items.length, 2);
});

test("matching group: rejects bad options, unknown keys and missing items", () => {
  assert.ok(validateListeningMatchingGroup({ ...validMatching, options: [validMatching.options[0]] }).error);
  assert.ok(
    validateListeningMatchingGroup({
      ...validMatching,
      options: [validMatching.options[0], validMatching.options[0]],
    }).error,
  );
  assert.match(
    validateListeningMatchingGroup({
      ...validMatching,
      items: [{ text: "James", correctAnswer: "Z" }],
    }).error ?? "",
    /Item 1 has a correct option that is not in the list/,
  );
  assert.ok(validateListeningMatchingGroup({ ...validMatching, items: [] }).error);
  assert.ok(
    validateListeningMatchingGroup({
      ...validMatching,
      items: [{ text: " ", correctAnswer: "A" }],
    }).error,
  );
});

test("matching group: repeated key needs allowReuse", () => {
  const repeated = {
    ...validMatching,
    items: [
      { text: "James", correctAnswer: "B" },
      { text: "Sarah", correctAnswer: "B" },
    ],
  };
  assert.match(validateListeningMatchingGroup(repeated).error ?? "", /same correct option/);
  assert.equal(validateListeningMatchingGroup({ ...repeated, allowReuse: true }).error, null);
});

test("matching group data is read defensively", () => {
  assert.deepEqual(readMatchingGroupData(null), { optionsTitle: "", allowReuse: false, options: [] });
  assert.deepEqual(readMatchingGroupData({ options: [{ label: "A" }, "x", { label: "B", text: "t" }] }).options, [
    { label: "B", text: "t" },
  ]);
  assert.equal(readMatchingCorrectAnswer({ correctAnswer: "B" }), "B");
  assert.equal(readMatchingCorrectAnswer([]), "");
});

test("matching items are graded by letter", () => {
  const options = (correct: string) =>
    ["A", "B", "C"].map((label) => ({ label, isCorrect: label === correct }));
  const items = [
    { id: 50, options: options("B"), noReuseGroupId: 1 },
    { id: 51, options: options("A"), noReuseGroupId: 1 },
  ];
  const result = gradeListeningAnswers(items, [
    { questionId: 50, answer: "B" },
    { questionId: 51, answer: "C" },
  ]);
  assert.equal(result.correctCount, 1);
  assert.equal(result.totalQuestions, 2);
  assert.deepEqual(result.graded.map((answer) => answer.isCorrect), [true, false]);
});

test("matching: unknown letter and reused letter are rejected", () => {
  const options = ["A", "B", "C"].map((label) => ({ label, isCorrect: label === "A" }));
  const noReuse = [
    { id: 60, options, noReuseGroupId: 2 },
    { id: 61, options, noReuseGroupId: 2 },
  ];
  assert.throws(() => gradeListeningAnswers(noReuse, [{ questionId: 60, answer: "Z" }]), /Invalid option/);
  assert.throws(
    () =>
      gradeListeningAnswers(noReuse, [
        { questionId: 60, answer: "A" },
        { questionId: 61, answer: "A" },
      ]),
    /only be used once/,
  );

  const reuse = noReuse.map((item) => ({ ...item, noReuseGroupId: undefined }));
  const result = gradeListeningAnswers(reuse, [
    { questionId: 60, answer: "A" },
    { questionId: 61, answer: "A" },
  ]);
  assert.equal(result.correctCount, 2);
});

console.log(`\n${passed} passed`);
