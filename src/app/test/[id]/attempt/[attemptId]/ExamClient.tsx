"use client";

import { useEffect, useRef, useState } from "react";
import { submitAttempt } from "../../../actions";
import ExamTimer from "@/components/exam/ExamTimer";
import ExamQuestionNav from "./ExamQuestionNav";
import {
  isTypedQuestionType,
  MATCHING_INFORMATION_TYPE,
  SENTENCE_BLANK,
  SENTENCE_COMPLETION_TYPE,
  SHORT_ANSWER_TYPE,
  splitSummaryTemplate,
  SUMMARY_COMPLETION_TEXT_TYPE,
  SUMMARY_COMPLETION_TYPE,
} from "@/lib/summaryCompletion";

// Matching Headings keep their choices under `headings`, Summary Completion
// under `wordBank`; both share the same {id, label, text} shape.
function getOptionList(
  questionGroupQuestionData: unknown,
  key: "headings" | "wordBank",
) {
  if (
    typeof questionGroupQuestionData !== "object" ||
    questionGroupQuestionData === null ||
    !(key in questionGroupQuestionData)
  ) {
    return [];
  }

  const headings = (questionGroupQuestionData as Record<string, unknown>)[key];

  if (!Array.isArray(headings)) {
    return [];
  }

  return headings.filter(
    (
      heading,
    ): heading is {
      id: string;
      label: string;
      text: string;
    } =>
      typeof heading === "object" &&
      heading !== null &&
      "id" in heading &&
      typeof heading.id === "string" &&
      "label" in heading &&
      typeof heading.label === "string" &&
      "text" in heading &&
      typeof heading.text === "string",
  );
}

function getMatchingHeadings(questionGroupQuestionData: unknown) {
  return getOptionList(questionGroupQuestionData, "headings");
}

function getSummaryTemplateText(questionGroupQuestionData: unknown) {
  if (
    typeof questionGroupQuestionData === "object" &&
    questionGroupQuestionData !== null &&
    "templateText" in questionGroupQuestionData &&
    typeof questionGroupQuestionData.templateText === "string"
  ) {
    return questionGroupQuestionData.templateText;
  }

  return "";
}

function getMatchingHeadingsAllowReuse(questionGroupQuestionData: unknown) {
  if (
    typeof questionGroupQuestionData !== "object" ||
    questionGroupQuestionData === null ||
    Array.isArray(questionGroupQuestionData) ||
    !("allowReuse" in questionGroupQuestionData)
  ) {
    return true;
  }

  return typeof questionGroupQuestionData.allowReuse === "boolean"
    ? questionGroupQuestionData.allowReuse
    : true;
}

function getPassageBlocks(contentBlocks: unknown) {
  if (!Array.isArray(contentBlocks)) {
    return [];
  }

  return contentBlocks.filter(
    (
      block,
    ): block is {
      id: string;
      label: string;
      content: string;
    } =>
      typeof block === "object" &&
      block !== null &&
      "id" in block &&
      typeof block.id === "string" &&
      "label" in block &&
      typeof block.label === "string" &&
      "content" in block &&
      typeof block.content === "string",
  );
}

function getQuestionDataString(questionData: unknown, key: string) {
  if (typeof questionData !== "object" || questionData === null) {
    return null;
  }

  const value = (questionData as Record<string, unknown>)[key];

  return typeof value === "string" ? value : null;
}

function getPassageBlockId(questionData: unknown) {
  return getQuestionDataString(questionData, "passageBlockId");
}

type Heading = {
  id: string;
  label: string;
  text: string;
};

type DragPayload = {
  headingId: string;
  fromQuestionId: number | null;
};

function parseDragPayload(raw: string): DragPayload | null {
  try {
    const parsed: unknown = JSON.parse(raw);

    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "headingId" in parsed &&
      typeof parsed.headingId === "string"
    ) {
      return {
        headingId: parsed.headingId,
        fromQuestionId:
          "fromQuestionId" in parsed &&
          typeof parsed.fromQuestionId === "number"
            ? parsed.fromQuestionId
            : null,
      };
    }
  } catch {
    // Ignore drags that did not originate from a heading chip.
  }

  return null;
}

function HeadingChip({
  heading,
  fromQuestionId,
  onRemove,
}: {
  heading: Heading;
  fromQuestionId: number | null;
  onRemove?: () => void;
}) {
  const [isDragging, setIsDragging] = useState(false);
  const isPlaced = fromQuestionId !== null;

  return (
    <div
      role="listitem"
      draggable
      onDragStart={(event) => {
        const payload: DragPayload = {
          headingId: heading.id,
          fromQuestionId,
        };

        event.dataTransfer.setData("text/plain", JSON.stringify(payload));
        event.dataTransfer.effectAllowed = "move";
        setIsDragging(true);
      }}
      onDragEnd={() => setIsDragging(false)}
      onDoubleClick={onRemove}
      className={`group flex cursor-grab items-center justify-between gap-space-sm rounded-[4px] border p-space-sm shadow-sm transition-all active:cursor-grabbing ${
        isPlaced
          ? "w-full border-secondary bg-surface-container-lowest"
          : "border-surface-container-highest bg-surface-container-low hover:border-secondary hover:bg-surface-container"
      } ${isDragging ? "opacity-40" : ""}`}
    >
      <div className="flex min-w-0 items-center gap-space-md">
        <span className="material-symbols-outlined shrink-0 text-[18px] text-outline group-hover:text-secondary">
          drag_indicator
        </span>

        <span className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-[2px] bg-surface-container-highest px-1 text-label-md text-on-surface">
          {heading.label}
        </span>

        <span className="truncate text-body-md text-on-surface">
          {heading.text}
        </span>
      </div>

      {isPlaced && onRemove ? (
        <button
          type="button"
          title="Double click heading or click here to return"
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
          className="ml-2 shrink-0 rounded-full p-1 text-on-surface-variant transition-colors hover:bg-error-container/30 hover:text-error"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>
      ) : (
        <span className="material-symbols-outlined text-[18px] text-outline-variant opacity-0 transition-opacity group-hover:opacity-100">
          open_with
        </span>
      )}
    </div>
  );
}

function HeadingDropzone({
  questionId,
  questionNumber,
  heading,
  onDropHeading,
  onClear,
}: {
  questionId: number;
  questionNumber: number;
  heading: Heading | undefined;
  onDropHeading: (payload: DragPayload) => void;
  onClear: () => void;
}) {
  const [isOver, setIsOver] = useState(false);

  return (
    <div
      id={`q${questionId}`}
      onDragOver={(event) => {
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsOver(false);

        const payload = parseDragPayload(
          event.dataTransfer.getData("text/plain"),
        );

        if (payload) {
          onDropHeading(payload);
        }
      }}
      className={`my-space-sm flex min-h-[58px] cursor-pointer items-center justify-center rounded-[4px] border-2 p-space-sm transition-all ${
        heading
          ? "border-solid border-secondary bg-secondary-fixed/15"
          : isOver
            ? "border-dashed border-secondary bg-secondary-fixed/20"
            : "border-dashed border-outline-variant bg-surface-container-low hover:border-secondary hover:bg-surface-container"
      }`}
    >
      {heading ? (
        <HeadingChip
          heading={heading}
          fromQuestionId={questionId}
          onRemove={onClear}
        />
      ) : (
        <div className="pointer-events-none flex items-center gap-space-xs text-label-md text-on-surface-variant">
          <span className="material-symbols-outlined text-[18px] text-secondary">
            move_to_inbox
          </span>
          <span>Drop Heading Here for [ Question {questionNumber} ]</span>
        </div>
      )}
    </div>
  );
}

function BlankDropzone({
  questionId,
  questionNumber,
  word,
  onDropWord,
  onClear,
}: {
  questionId: number;
  questionNumber: number;
  word: Heading | undefined;
  onDropWord: (payload: DragPayload) => void;
  onClear: () => void;
}) {
  const [isOver, setIsOver] = useState(false);

  return (
    <span
      id={`q${questionId}`}
      onDragOver={(event) => {
        event.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsOver(false);

        const payload = parseDragPayload(
          event.dataTransfer.getData("text/plain"),
        );

        if (payload) {
          onDropWord(payload);
        }
      }}
      className={`mx-1 inline-flex min-w-28 items-center justify-center rounded-[4px] border-2 px-space-sm py-0.5 align-middle transition-all ${
        word
          ? "border-solid border-secondary bg-secondary-fixed/15"
          : isOver
            ? "border-dashed border-secondary bg-secondary-fixed/20"
            : "border-dashed border-outline-variant bg-surface-container-lowest hover:border-secondary"
      }`}
    >
      {word ? (
        <span
          draggable
          onDragStart={(event) => {
            const payload: DragPayload = {
              headingId: word.id,
              fromQuestionId: questionId,
            };

            event.dataTransfer.setData("text/plain", JSON.stringify(payload));
            event.dataTransfer.effectAllowed = "move";
          }}
          onDoubleClick={onClear}
          className="inline-flex cursor-grab items-center gap-1 text-label-md text-on-surface active:cursor-grabbing"
        >
          <span className="flex h-5 min-w-5 items-center justify-center rounded-[2px] bg-surface-container-highest px-1 text-label-sm">
            {word.label}
          </span>
          {word.text}
          <button
            type="button"
            title="Double click word or click here to return"
            onClick={onClear}
            className="rounded-full p-0.5 text-on-surface-variant transition-colors hover:bg-error-container/30 hover:text-error"
          >
            <span className="material-symbols-outlined text-[14px]">close</span>
          </button>
        </span>
      ) : (
        <span className="text-label-md text-on-surface-variant">
          {questionNumber}
        </span>
      )}
    </span>
  );
}

function TypedBlankInput({
  questionId,
  questionNumber,
  value,
  onChange,
}: {
  questionId: number;
  questionNumber: number;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <input
      id={`q${questionId}`}
      type="text"
      value={value}
      placeholder={String(questionNumber)}
      onChange={(event) => onChange(event.target.value)}
      autoComplete="off"
      spellCheck={false}
      className="mx-1 inline-block w-36 select-text rounded-[4px] border-2 border-outline-variant bg-surface-container-lowest px-space-sm py-0.5 text-center align-middle text-label-md text-on-surface placeholder:text-on-surface-variant focus:border-secondary focus:outline-none"
    />
  );
}

function getGroupTitle(type: string) {
  switch (type) {
    case SUMMARY_COMPLETION_TEXT_TYPE:
      return "Summary Completion";
    case SUMMARY_COMPLETION_TYPE:
      return "Summary Completion";
    case MATCHING_INFORMATION_TYPE:
      return "Matching Information";
    case SENTENCE_COMPLETION_TYPE:
      return "Sentence Completion";
    case SHORT_ANSWER_TYPE:
      return "Short Answer Questions";
    case "matching_headings":
      return "Matching Headings Exercise";
    case "tfng":
      return "True / False / Not Given";
    case "multiple_choice":
      return "Multiple Choice";
    default:
      return "Questions";
  }
}

type ExamClientProps = {
  attemptId: number;
  expiresAt: string;
  testName: string;
  candidateName: string;
  candidateId: string;
  passages: {
    id: number;
    title: string;
    content: string;
    contentBlocks: unknown;
    questionGroups: {
      id: number;
      type: string;
      instructions: string;
      sortOrder: number;
      questionData: unknown;
      questions: {
        id: number;
        questionText: string;
        sortOrder: number;
        questionData: unknown;
        options: {
          id: number;
          label: string;
          optionText: string;
        }[];
      }[];
    }[];
  }[];
};

export default function ExamClient({
  attemptId,
  expiresAt,
  testName,
  candidateName,
  candidateId,
  passages,
}: ExamClientProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<number, string>
  >({});

  const [currentPassageIndex, setCurrentPassageIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [leftPaneWidth, setLeftPaneWidth] = useState(50);
  const [isResizing, setIsResizing] = useState(false);
  const [isTimerVisible, setIsTimerVisible] = useState(true);
  const [selectionToolbar, setSelectionToolbar] = useState<{
    top: number;
    left: number;
  } | null>(null);

  const leftPaneRef = useRef<HTMLElement>(null);
  const passageScrollRef = useRef<HTMLDivElement>(null);

  const currentPassage = passages[currentPassageIndex];

  const currentPassageBlocks = getPassageBlocks(currentPassage?.contentBlocks);

  const questionNavItems = passages.flatMap((passage, passageIndex) =>
    passage.questionGroups.flatMap((group) =>
      group.questions.map((question) => ({
        questionId: question.id,
        questionNumber: 0,
        passageIndex,
      })),
    ),
  );

  questionNavItems.forEach((item, index) => {
    item.questionNumber = index + 1;
  });

  const questionNumberMap = new Map(
    questionNavItems.map((item) => [item.questionId, item.questionNumber]),
  );

  // Show the floating Highlight/Note toolbar when passage text is selected.
  useEffect(() => {
    function handleMouseUp() {
      const selection = window.getSelection();
      const passageElement = passageScrollRef.current;
      const paneElement = leftPaneRef.current;

      if (
        !selection ||
        selection.isCollapsed ||
        !passageElement ||
        !paneElement ||
        selection.toString().trim().length <= 2 ||
        !passageElement.contains(selection.anchorNode)
      ) {
        setSelectionToolbar(null);
        return;
      }

      const rect = selection.getRangeAt(0).getBoundingClientRect();
      const paneRect = paneElement.getBoundingClientRect();

      setSelectionToolbar({
        top: rect.top - paneRect.top - 38,
        left: rect.left - paneRect.left + rect.width / 2 - 50,
      });
    }

    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  function handleHighlightSelection() {
    const selection = window.getSelection();

    if (selection && selection.rangeCount > 0) {
      const mark = document.createElement("mark");

      mark.className = "rounded-[2px] bg-yellow-200 px-0.5 text-on-surface";

      try {
        selection.getRangeAt(0).surroundContents(mark);
      } catch {
        // Selection crosses element boundaries; leave it unhighlighted.
      }

      selection.removeAllRanges();
    }

    setSelectionToolbar(null);
  }

  function handleClearHighlights() {
    passageScrollRef.current?.querySelectorAll("mark").forEach((mark) => {
      mark.replaceWith(...mark.childNodes);
    });
  }

  function handleAnswerChange(questionId: number, answer: string) {
    setSelectedAnswers((current) => ({
      ...current,
      [questionId]: answer,
    }));
  }

  function handleClearAnswers(questionIds: number[]) {
    setSelectedAnswers((current) => {
      const next = { ...current };

      for (const questionId of questionIds) {
        delete next[questionId];
      }

      return next;
    });
  }

  function handleDropHeading(
    questionId: number,
    allowReuse: boolean,
    payload: DragPayload,
  ) {
    setSelectedAnswers((current) => {
      const next = { ...current };

      // A heading dragged out of another slot moves instead of copying.
      if (
        payload.fromQuestionId !== null &&
        payload.fromQuestionId !== questionId
      ) {
        delete next[payload.fromQuestionId];
      }

      if (!allowReuse) {
        for (const [otherQuestionId, answer] of Object.entries(next)) {
          if (
            Number(otherQuestionId) !== questionId &&
            answer === payload.headingId
          ) {
            delete next[Number(otherQuestionId)];
          }
        }
      }

      next[questionId] = payload.headingId;

      return next;
    });
  }

  function handleResizeStart(event: React.PointerEvent<HTMLDivElement>) {
    event.preventDefault();

    setIsResizing(true);

    const handle = event.currentTarget;

    handle.setPointerCapture(event.pointerId);
  }

  function handleResize(event: React.PointerEvent<HTMLDivElement>) {
    if (!isResizing) return;

    const main = event.currentTarget.parentElement;

    if (!main) return;

    const rect = main.getBoundingClientRect();

    const newWidth = ((event.clientX - rect.left) / rect.width) * 100;

    // Prevent either pane from becoming too small.
    const clampedWidth = Math.min(75, Math.max(25, newWidth));

    setLeftPaneWidth(clampedWidth);
  }

  function handleResizeEnd(event: React.PointerEvent<HTMLDivElement>) {
    if (!isResizing) return;

    setIsResizing(false);

    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Pointer capture may already have been released.
    }
  }

  async function handleSubmit() {
    if (isSubmitting) return;

    setIsSubmitting(true);
    setSubmitMessage("");

    try {
      const answers = Object.entries(selectedAnswers).map(
        ([questionId, answer]) => ({
          questionId: Number(questionId),
          answer,
        }),
      );

      const formData = new FormData();

      formData.set("answers", JSON.stringify(answers));

      await submitAttempt(attemptId, formData);
    } catch (error) {
      console.error("Failed to submit attempt:", error);

      setSubmitMessage(
        error instanceof Error ? error.message : "Failed to submit test.",
      );

      setIsSubmitting(false);
    }
  }

  function handleSelectQuestion(questionId: number, passageIndex: number) {
    setCurrentPassageIndex(passageIndex);

    setTimeout(() => {
      const target = document.getElementById(`q${questionId}`);

      if (!target) return;

      document.querySelectorAll(".question-item").forEach((element) => {
        element.classList.remove("highlight");
      });

      target.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });

      target.classList.add("highlight");

      setTimeout(() => {
        target.classList.remove("highlight");
      }, 2000);
    }, 50);
  }

  const passageQuestionNumbers = questionNavItems
    .filter((item) => item.passageIndex === currentPassageIndex)
    .map((item) => item.questionNumber);

  const firstPassageQuestion = passageQuestionNumbers[0];
  const lastPassageQuestion =
    passageQuestionNumbers[passageQuestionNumbers.length - 1];

  // Matching-heading questions keyed by the passage paragraph they point at.
  const matchingQuestionsByBlock = new Map<
    string,
    {
      questionId: number;
      groupQuestionData: unknown;
    }[]
  >();

  for (const group of currentPassage?.questionGroups ?? []) {
    if (group.type !== "matching_headings") continue;

    for (const question of group.questions) {
      const blockId = getPassageBlockId(question.questionData);

      if (!blockId) continue;

      matchingQuestionsByBlock.set(blockId, [
        ...(matchingQuestionsByBlock.get(blockId) ?? []),
        { questionId: question.id, groupQuestionData: group.questionData },
      ]);
    }
  }

  return (
    <div className="exam-root select-none bg-surface-bright text-body-md text-on-surface antialiased">
      {/* Header */}
      <header className="fixed left-0 right-0 top-0 z-50 border-b border-surface-container-highest bg-surface-container-low">
        <div className="flex h-14 w-full items-center justify-between px-gutter">
          <div className="flex items-center gap-space-md">
            <div className="flex flex-col">
              <span className="text-label-md leading-tight text-on-surface">
                {candidateName}
              </span>
              <span className="text-body-sm leading-tight text-on-surface-variant">
                Candidate ID: {candidateId}
              </span>
            </div>

            <span className="h-6 w-px bg-surface-container-highest" />

            <div className="flex items-center gap-space-xs">
              <span className="rounded-[2px] bg-surface-container px-space-xs py-0.5 text-label-sm text-on-surface">
                ACADEMIC
              </span>
              <span className="text-body-sm font-medium text-on-surface-variant">
                {testName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-space-sm">
            <ExamTimer
              expiresAt={expiresAt}
              onExpire={handleSubmit}
              visible={isTimerVisible}
            />

            <button
              type="button"
              onClick={() => setIsTimerVisible((visible) => !visible)}
              className="flex items-center gap-1 rounded-[2px] bg-surface-container px-space-sm py-1 text-label-sm text-on-surface transition-colors hover:bg-surface-container-high"
            >
              <span className="material-symbols-outlined text-[16px]">
                {isTimerVisible ? "visibility_off" : "visibility"}
              </span>
              {isTimerVisible ? "Hide" : "Show"}
            </button>
          </div>

          <div className="flex items-center gap-space-sm">
            <button
              type="button"
              title="Help Instructions"
              className="flex items-center rounded-[2px] p-1.5 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[20px]">
                help
              </span>
            </button>

            <button
              type="button"
              title="Audio and Interface Settings"
              className="flex items-center rounded-[2px] p-1.5 text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[20px]">
                settings
              </span>
            </button>

            <button
              type="button"
              className="flex items-center gap-1 rounded-[2px] px-space-sm py-1 text-label-sm text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[18px] text-primary">
                flag
              </span>
              Review Later
            </button>

            {submitMessage && (
              <div className="max-w-xs text-body-sm text-error">
                {submitMessage}
              </div>
            )}

            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="ml-space-xs rounded-[2px] bg-primary px-space-md py-1.5 text-label-md text-on-primary transition-colors hover:bg-primary-container disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? "Submitting..." : "Submit Exam"}
            </button>

            <div className="flex h-8 w-8 items-center justify-center rounded-[0.75rem] bg-primary">
              <span className="material-symbols-outlined text-[18px] text-on-primary">
                person
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="min-h-[calc(100vh-7.5rem)] w-full bg-surface pb-16 pt-14">
        <div
          className={`relative flex h-[calc(100vh-7.5rem)] min-h-0 w-full flex-row overflow-hidden bg-surface-container-low ${
            isResizing ? "cursor-col-resize select-none" : ""
          }`}
        >
          {/* Left pane: reading passage */}
          <section
            ref={leftPaneRef}
            className="relative flex h-full min-w-0 flex-col overflow-hidden border-r border-surface-container-highest bg-surface-container-lowest"
            style={{ width: `${leftPaneWidth}%` }}
          >
            {currentPassage && (
              <>
                <div className="flex shrink-0 items-center justify-between border-b border-surface-container-highest bg-surface-container-low px-space-lg py-space-md">
                  <div className="flex min-w-0 items-center gap-space-sm">
                    <span className="shrink-0 rounded-[2px] bg-inverse-surface px-space-sm py-0.5 text-label-sm uppercase tracking-wide text-inverse-on-surface">
                      Passage {currentPassageIndex + 1}
                    </span>
                    <h1 className="truncate text-headline-sm tracking-tight text-on-surface">
                      {currentPassage.title}
                    </h1>
                  </div>

                  <div className="flex shrink-0 items-center gap-space-xs">
                    <button
                      type="button"
                      className="flex items-center gap-1 rounded-[2px] border border-surface-container-highest bg-surface-container-lowest px-space-sm py-1 text-label-sm text-on-surface-variant transition-colors hover:text-on-surface"
                    >
                      <span className="material-symbols-outlined text-[16px] text-tertiary">
                        edit_note
                      </span>
                      Highlight
                    </button>

                    <button
                      type="button"
                      onClick={handleClearHighlights}
                      className="flex items-center gap-1 rounded-[2px] px-space-sm py-1 text-label-sm text-on-surface-variant transition-colors hover:text-error"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        ink_eraser
                      </span>
                      Clear Notes
                    </button>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-space-sm border-b border-surface-container-highest bg-surface-container px-space-lg py-space-sm text-body-sm text-on-surface-variant">
                  <span className="material-symbols-outlined text-[18px] text-secondary">
                    info
                  </span>
                  <span>
                    You should spend about 20 minutes on Questions{" "}
                    {firstPassageQuestion}-{lastPassageQuestion}, which are
                    based on Reading Passage {currentPassageIndex + 1} below.
                  </span>
                </div>

                <div
                  ref={passageScrollRef}
                  className="relative flex-1 select-text space-y-space-lg overflow-y-auto p-space-lg text-body-md leading-relaxed text-on-surface"
                >
                  {currentPassageBlocks.length > 0
                    ? currentPassageBlocks.map((block) => {
                        const blockQuestions =
                          matchingQuestionsByBlock.get(block.id) ?? [];

                        return (
                          <article
                            key={block.id}
                            className="scroll-mt-4 rounded-[2px] p-space-sm transition-colors"
                          >
                            <div className="mb-2 flex items-center justify-between gap-space-sm">
                              <div className="flex items-center gap-space-xs">
                                <span className="flex h-6 w-6 items-center justify-center rounded-[2px] bg-secondary text-label-md text-on-secondary">
                                  {block.label}
                                </span>
                                <span className="text-label-md uppercase tracking-wider text-on-surface">
                                  Paragraph {block.label}
                                </span>
                              </div>

                              {blockQuestions.length > 0 && (
                                <span className="rounded-[2px] bg-surface-container px-space-xs py-0.5 text-label-sm text-on-surface-variant">
                                  Question{" "}
                                  {blockQuestions
                                    .map(
                                      ({ questionId }) =>
                                        questionNumberMap.get(questionId) ?? 0,
                                    )
                                    .join(", ")}
                                </span>
                              )}
                            </div>

                            {blockQuestions.map(
                              ({ questionId, groupQuestionData }) => {
                                const headingId = selectedAnswers[questionId];

                                const heading = getMatchingHeadings(
                                  groupQuestionData,
                                ).find((item) => item.id === headingId);

                                const allowReuse =
                                  getMatchingHeadingsAllowReuse(
                                    groupQuestionData,
                                  );

                                return (
                                  <HeadingDropzone
                                    key={questionId}
                                    questionId={questionId}
                                    questionNumber={
                                      questionNumberMap.get(questionId) ?? 0
                                    }
                                    heading={heading}
                                    onDropHeading={(payload) =>
                                      handleDropHeading(
                                        questionId,
                                        allowReuse,
                                        payload,
                                      )
                                    }
                                    onClear={() =>
                                      handleClearAnswers([questionId])
                                    }
                                  />
                                );
                              },
                            )}

                            {block.content
                              .split(/\n+/)
                              .filter(Boolean)
                              .map((paragraph, index) => (
                                <p
                                  key={index}
                                  className="mt-2 text-justify text-on-surface"
                                >
                                  {paragraph}
                                </p>
                              ))}
                          </article>
                        );
                      })
                    : currentPassage.content
                        .split(/\n+/)
                        .filter(Boolean)
                        .map((paragraph, index) => (
                          <p
                            key={index}
                            className="rounded-[2px] p-space-sm text-justify text-on-surface"
                          >
                            {paragraph}
                          </p>
                        ))}
                </div>

                {selectionToolbar && (
                  <div
                    className="absolute z-30 flex items-center gap-1 rounded-[2px] bg-inverse-surface px-1.5 py-1 text-label-sm text-inverse-on-surface shadow-md"
                    style={{
                      top: selectionToolbar.top,
                      left: selectionToolbar.left,
                    }}
                    onMouseDown={(event) => event.preventDefault()}
                  >
                    <button
                      type="button"
                      onClick={handleHighlightSelection}
                      className="flex items-center gap-1 rounded-[2px] px-2 py-0.5 hover:bg-on-surface-variant"
                    >
                      <span className="h-3 w-3 rounded-full bg-yellow-300" />
                      Highlight
                    </button>

                    <span className="h-3 w-px bg-outline" />

                    <button
                      type="button"
                      className="flex items-center gap-1 rounded-[2px] px-2 py-0.5 hover:bg-on-surface-variant"
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        note_add
                      </span>
                      Note
                    </button>
                  </div>
                )}
              </>
            )}
          </section>

          {/* Divider resizer */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize passage and question panes"
            onPointerDown={handleResizeStart}
            onPointerMove={handleResize}
            onPointerUp={handleResizeEnd}
            onPointerCancel={handleResizeEnd}
            className="flex h-full w-2.5 shrink-0 cursor-col-resize items-center justify-center border-x border-surface-container-highest bg-surface-container transition-colors hover:bg-secondary-fixed active:bg-secondary"
          >
            <div className="h-8 w-0.5 rounded-[2px] bg-outline-variant" />
          </div>

          {/* Right pane: questions */}
          <section className="flex h-full min-w-0 flex-1 flex-col overflow-y-auto bg-surface-container-lowest">
            {currentPassage &&
              currentPassage.questionGroups.map((group) => {
                const groupQuestionIds = group.questions.map(
                  (question) => question.id,
                );

                const firstQuestionNumber =
                  questionNumberMap.get(group.questions[0]?.id) ?? 0;

                const lastQuestionNumber =
                  questionNumberMap.get(
                    group.questions[group.questions.length - 1]?.id,
                  ) ?? 0;

                const isMatching = group.type === "matching_headings";
                const isSummary = group.type === SUMMARY_COMPLETION_TYPE;
                const isTyped = group.type === SUMMARY_COMPLETION_TEXT_TYPE;
                const isShortAnswer = isTypedQuestionType(group.type);
                const isMatchingInfo = group.type === MATCHING_INFORMATION_TYPE;
                const isChoiceGroup = isMatching || isSummary;

                const headings = getOptionList(
                  group.questionData,
                  isSummary ? "wordBank" : "headings",
                );
                const allowReuse = getMatchingHeadingsAllowReuse(
                  group.questionData,
                );

                const placedCount = groupQuestionIds.filter(
                  (questionId) => selectedAnswers[questionId] !== undefined,
                ).length;

                const allPlaced =
                  groupQuestionIds.length > 0 &&
                  placedCount === groupQuestionIds.length;

                const placedHeadingIds = new Set(
                  groupQuestionIds.flatMap((questionId) =>
                    selectedAnswers[questionId] !== undefined
                      ? [selectedAnswers[questionId]]
                      : [],
                  ),
                );

                const poolHeadings = allowReuse
                  ? headings
                  : headings.filter(
                      (heading) => !placedHeadingIds.has(heading.id),
                    );

                return (
                  <div key={group.id} className="shrink-0">
                    <div className="flex shrink-0 items-center justify-between border-b border-surface-container-highest bg-surface-container-low px-space-lg py-space-md">
                      <div>
                        <span className="text-label-sm font-bold uppercase tracking-wide text-secondary">
                          Questions {firstQuestionNumber}–{lastQuestionNumber}
                        </span>
                        <h2 className="mt-0.5 text-headline-sm text-on-surface">
                          {getGroupTitle(group.type)}
                        </h2>
                      </div>

                      {(isChoiceGroup || isTyped || isShortAnswer || isMatchingInfo) && (
                        <div className="flex items-center gap-space-xs">
                          <span
                            className={`rounded-[2px] px-space-sm py-1 text-label-sm ${
                              allPlaced
                                ? "bg-secondary text-on-secondary"
                                : "bg-surface-container text-on-surface"
                            }`}
                          >
                            {placedCount} of {groupQuestionIds.length}{" "}
                            {isTyped || isShortAnswer || isMatchingInfo
                              ? "Answered"
                              : "Placed"}
                          </span>

                          <button
                            type="button"
                            title="Reset all placed answers"
                            onClick={() => handleClearAnswers(groupQuestionIds)}
                            className="rounded-[2px] p-1 text-on-surface-variant transition-colors hover:bg-error-container/20 hover:text-error"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              restart_alt
                            </span>
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="shrink-0 border-b border-surface-container-highest bg-secondary-fixed/30 px-space-lg py-space-md">
                      <p className="text-body-sm leading-relaxed text-on-secondary-fixed">
                        <strong className="font-semibold text-secondary">
                          Instructions:
                        </strong>{" "}
                        {group.instructions}
                      </p>

                      {isChoiceGroup && (
                        <div className="mt-2 flex items-center gap-1.5 text-label-sm text-on-surface-variant">
                          <span className="material-symbols-outlined text-[16px] text-tertiary">
                            touch_app
                          </span>
                          <span>
                            Tip: You can <strong>double-click</strong> any
                            placed {isSummary ? "word" : "heading"} in the{" "}
                            {isSummary ? "summary" : "passage"} (or tap ×) to
                            return it here.
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-space-lg">
                      {isChoiceGroup || isTyped ? (
                        <>
                          {(isSummary || isTyped) && (
                            <div className="mb-space-lg rounded-[4px] border border-surface-container-highest bg-surface-container-low p-space-md text-body-md leading-10 text-on-surface">
                              {splitSummaryTemplate(
                                getSummaryTemplateText(group.questionData),
                              ).map((segment, index) => {
                                if (segment.type === "text") {
                                  return (
                                    <span
                                      key={index}
                                      className="whitespace-pre-line"
                                    >
                                      {segment.value}
                                    </span>
                                  );
                                }

                                const blankQuestion = group.questions.find(
                                  (question) =>
                                    getQuestionDataString(
                                      question.questionData,
                                      "blankId",
                                    ) === segment.blankId,
                                );

                                if (!blankQuestion) {
                                  return <span key={index}>____</span>;
                                }

                                if (isTyped) {
                                  return (
                                    <TypedBlankInput
                                      key={index}
                                      questionId={blankQuestion.id}
                                      questionNumber={
                                        questionNumberMap.get(
                                          blankQuestion.id,
                                        ) ?? 0
                                      }
                                      value={
                                        selectedAnswers[blankQuestion.id] ?? ""
                                      }
                                      onChange={(value) =>
                                        value.trim() === ""
                                          ? handleClearAnswers([
                                              blankQuestion.id,
                                            ])
                                          : handleAnswerChange(
                                              blankQuestion.id,
                                              value,
                                            )
                                      }
                                    />
                                  );
                                }

                                return (
                                  <BlankDropzone
                                    key={index}
                                    questionId={blankQuestion.id}
                                    questionNumber={
                                      questionNumberMap.get(blankQuestion.id) ??
                                      0
                                    }
                                    word={headings.find(
                                      (word) =>
                                        word.id ===
                                        selectedAnswers[blankQuestion.id],
                                    )}
                                    onDropWord={(payload) =>
                                      handleDropHeading(
                                        blankQuestion.id,
                                        allowReuse,
                                        payload,
                                      )
                                    }
                                    onClear={() =>
                                      handleClearAnswers([blankQuestion.id])
                                    }
                                  />
                                );
                              })}
                            </div>
                          )}

                          {!isTyped && (
                            <>
                              <div className="mb-space-sm flex items-center justify-between">
                                <span className="flex items-center gap-1.5 text-label-md uppercase tracking-wider text-on-surface">
                                  <span className="material-symbols-outlined text-[18px] text-secondary">
                                    drag_indicator
                                  </span>
                                  {isSummary ? "Word Bank" : "List of Headings"}
                                </span>
                                <span className="text-label-sm text-on-surface-variant">
                                  {poolHeadings.length} Options Available
                                </span>
                              </div>

                              <div className="space-y-space-sm" role="list">
                                {poolHeadings.map((heading) => (
                                  <HeadingChip
                                    key={heading.id}
                                    heading={heading}
                                    fromQuestionId={null}
                                  />
                                ))}
                              </div>
                            </>
                          )}
                        </>
                      ) : (
                        <div className="space-y-space-md">
                          {group.questions.map((question) => {
                            const questionNumber =
                              questionNumberMap.get(question.id) ?? 0;

                            const choices =
                              group.type === "multiple_choice"
                                ? question.options.map((option) => ({
                                    value: option.label,
                                    label: `${option.label}.`,
                                    text: option.optionText,
                                  }))
                                : group.type === "tfng"
                                  ? ["TRUE", "FALSE", "NOT GIVEN"].map(
                                      (answer) => ({
                                        value: answer,
                                        label: "",
                                        text: answer,
                                      }),
                                    )
                                  : group.type === MATCHING_INFORMATION_TYPE
                                    ? currentPassageBlocks
                                        .filter(
                                          (block) =>
                                            allowReuse ||
                                            selectedAnswers[question.id] ===
                                              block.id ||
                                            !placedHeadingIds.has(block.id),
                                        )
                                        .map((block) => ({
                                          value: block.id,
                                          label: `Paragraph ${block.label}`,
                                          text: "",
                                        }))
                                    : [];

                            const isSentence =
                              group.type === SENTENCE_COMPLETION_TYPE;
                            const stemParts =
                              question.questionText.split(SENTENCE_BLANK);
                            const typedInput = (
                              <input
                                type="text"
                                value={selectedAnswers[question.id] ?? ""}
                                placeholder={
                                  isSentence ? "" : "Type your answer"
                                }
                                onChange={(event) =>
                                  event.target.value.trim() === ""
                                    ? handleClearAnswers([question.id])
                                    : handleAnswerChange(
                                        question.id,
                                        event.target.value,
                                      )
                                }
                                autoComplete="off"
                                spellCheck={false}
                                className={`select-text rounded-[4px] border-2 border-outline-variant bg-surface-container-lowest px-space-sm py-space-xs text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-secondary focus:outline-none ${
                                  isSentence ? "w-40" : "mt-space-sm w-full"
                                }`}
                              />
                            );

                            return (
                              <div
                                key={question.id}
                                id={`q${question.id}`}
                                className="question-item rounded-[4px] border border-surface-container-highest p-space-md"
                              >
                                <div className="flex flex-wrap items-center gap-space-sm">
                                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] bg-secondary text-label-md text-on-secondary">
                                    {questionNumber}
                                  </span>
                                  <span className="text-body-md text-on-surface">
                                    {isSentence
                                      ? stemParts[0]
                                      : question.questionText}
                                  </span>
                                  {isSentence && typedInput}
                                  {isSentence && (
                                    <span className="text-body-md text-on-surface">
                                      {stemParts.slice(1).join(SENTENCE_BLANK)}
                                    </span>
                                  )}
                                </div>

                                {isShortAnswer && !isSentence && typedInput}

                                <div className="mt-space-sm flex flex-col gap-space-sm">
                                  {choices.map((choice) => {
                                    const isSelected =
                                      selectedAnswers[question.id] ===
                                      choice.value;

                                    return (
                                      <label
                                        key={choice.value}
                                        className={`flex cursor-pointer items-center gap-space-sm rounded-[4px] border p-space-sm transition-all ${
                                          isSelected
                                            ? "border-secondary bg-secondary-fixed/20"
                                            : "border-surface-container-highest bg-surface-container-low hover:border-secondary hover:bg-surface-container"
                                        }`}
                                      >
                                        <input
                                          type="radio"
                                          name={`q${question.id}`}
                                          value={choice.value}
                                          checked={isSelected}
                                          onChange={() =>
                                            handleAnswerChange(
                                              question.id,
                                              choice.value,
                                            )
                                          }
                                          className="accent-secondary"
                                        />

                                        <span className="text-body-md text-on-surface">
                                          {choice.label && (
                                            <strong>{choice.label}</strong>
                                          )}{" "}
                                          {choice.text}
                                        </span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
          </section>
        </div>
      </main>

      <ExamQuestionNav
        questions={questionNavItems}
        selectedAnswers={selectedAnswers}
        currentPassageIndex={currentPassageIndex}
        passageCount={passages.length}
        onSelectQuestion={handleSelectQuestion}
        onSelectPassage={setCurrentPassageIndex}
      />
    </div>
  );
}
