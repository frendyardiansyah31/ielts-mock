"use client";

import QuestionEditor from "./QuestionEditor";
import MatchingHeadingsEditor from "./MatchingHeadingsEditor";
import SummaryCompletionEditor from "./SummaryCompletionEditor";
import SummaryCompletionQuestionEditor from "./SummaryCompletionQuestionEditor";
import {
  isSummaryType,
  isTypedQuestionType,
  MATCHING_INFORMATION_TYPE,
  SUMMARY_COMPLETION_TEXT_TYPE,
} from "@/lib/summaryCompletion";
import type { MatchingHeading, PassageBlock } from "@/types/passage";

export type QuestionDraft = {
  id: string;
  questionText: string;
  explanation?: string;
  questionData: Record<string, unknown>;
};

type QuestionGroupEditorProps = {
  type: string;
  questions: QuestionDraft[];
  onChange: (questions: QuestionDraft[]) => void;
  headings: MatchingHeading[];
  onHeadingsChange: (headings: MatchingHeading[]) => void;
  templateText: string;
  onTemplateTextChange: (templateText: string) => void;
  wordBank: MatchingHeading[];
  onWordBankChange: (wordBank: MatchingHeading[]) => void;
  passageBlocks?: PassageBlock[];
};

export function createEmptyQuestion(type: string): QuestionDraft {
  return {
    id: crypto.randomUUID(),
    questionText: isSummaryType(type) ? "Blank" : "",
    questionData:
      type === "tfng"
        ? {
            correctAnswer: "",
          }
        : type === MATCHING_INFORMATION_TYPE
          ? {
              correctAnswer: "",
            }
          : type === "matching_headings"
            ? {
                passageBlockId: "",
                correctAnswer: "",
              }
            : isSummaryType(type)
              ? {
                  blankId: "",
                  correctAnswer: "",
                }
              : isTypedQuestionType(type)
                ? {
                    correctAnswer: "",
                    alternativeAnswers: [],
                  }
                : {
                    options: [
                      {
                        id: crypto.randomUUID(),
                        label: "A",
                        text: "",
                      },
                      {
                        id: crypto.randomUUID(),
                        label: "B",
                        text: "",
                      },
                    ],
                    correctAnswer: [],
                  },
  };
}

export default function QuestionGroupEditor({
  type,
  questions,
  onChange,
  headings,
  onHeadingsChange,
  templateText,
  onTemplateTextChange,
  wordBank,
  onWordBankChange,
  passageBlocks = [],
}: QuestionGroupEditorProps) {
  function addQuestion() {
    onChange([...questions, createEmptyQuestion(type)]);
  }

  function removeQuestion(id: string) {
    onChange(questions.filter((question) => question.id !== id));
  }

  function updateQuestion(updatedQuestion: QuestionDraft) {
    onChange(
      questions.map((question) =>
        question.id === updatedQuestion.id ? updatedQuestion : question,
      ),
    );
  }

  return (
    <div className="space-y-6">
      {type === "matching_headings" && (
        <MatchingHeadingsEditor
          headings={headings}
          onChange={onHeadingsChange}
        />
      )}
      {isSummaryType(type) && (
        <>
          <SummaryCompletionEditor
            templateText={templateText}
            onTemplateTextChange={onTemplateTextChange}
            wordBank={wordBank}
            onWordBankChange={onWordBankChange}
            showWordBank={type !== SUMMARY_COMPLETION_TEXT_TYPE}
          />

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-gray-900">
              Blanks &amp; Answer Key Mapping
            </h3>

            {questions.map((question, index) => (
              <SummaryCompletionQuestionEditor
                key={question.id}
                question={question}
                questionNumber={index + 1}
                templateText={templateText}
                wordBank={wordBank}
                typed={type === SUMMARY_COMPLETION_TEXT_TYPE}
                onChange={updateQuestion}
                onRemove={
                  questions.length > 1
                    ? () => removeQuestion(question.id)
                    : undefined
                }
              />
            ))}
          </div>
        </>
      )}
      {!isSummaryType(type) &&
        questions.map((question, index) => (
          <div
            key={question.id}
            className="rounded-lg border border-gray-200 bg-gray-50 p-4"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900">
                Question {index + 1}
              </h3>

              {questions.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeQuestion(question.id)}
                  className="text-sm text-gray-500 hover:text-gray-900"
                >
                  Remove
                </button>
              )}
            </div>

            <QuestionEditor
              type={type}
              question={question}
              onChange={updateQuestion}
              passageBlocks={passageBlocks}
              headings={headings}
            />
          </div>
        ))}

      <button
        type="button"
        onClick={addQuestion}
        className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
      >
        {isSummaryType(type) ? "+ Add Blank" : "+ Add Question"}
      </button>
    </div>
  );
}
