import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import QuestionGroupForm from "../../../QuestionGroupForm";
import { updateQuestionGroup } from "../../../../actions";
import type { PassageBlock } from "@/types/passage";
import { isSummaryType, isTypedQuestionType } from "@/lib/summaryCompletion";

function getStringField(data: unknown, key: string) {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return "";
  }

  const value = (data as Record<string, unknown>)[key];

  return typeof value === "string" ? value : "";
}

function getAlternativeAnswers(data: unknown) {
  if (typeof data !== "object" || data === null) {
    return [];
  }

  const list = (data as Record<string, unknown>).alternativeAnswers;

  return Array.isArray(list)
    ? list.filter((item): item is string => typeof item === "string")
    : [];
}

function getOptionList(data: unknown, key: string) {
  if (typeof data !== "object" || data === null) {
    return [];
  }

  const list = (data as Record<string, unknown>)[key];

  return Array.isArray(list)
    ? list.filter(
        (item): item is { id: string; label: string; text: string } =>
          typeof item === "object" &&
          item !== null &&
          typeof item.id === "string" &&
          typeof item.label === "string" &&
          typeof item.text === "string",
      )
    : [];
}

type EditQuestionGroupPageProps = {
  params: Promise<{
    id: string;
    groupId: string;
  }>;
};

export default async function EditQuestionGroupPage({
  params,
}: EditQuestionGroupPageProps) {
  const { id, groupId } = await params;

  const passageId = Number(id);
  const questionGroupId = Number(groupId);

  if (Number.isNaN(passageId) || Number.isNaN(questionGroupId)) {
    notFound();
  }

  const questionGroup = await prisma.questionGroup.findUnique({
    where: {
      id: questionGroupId,
    },
    include: {
      passage: true,
      questions: {
        include: {
          options: {
            orderBy: {
              sortOrder: "asc",
            },
          },
        },
        orderBy: {
          sortOrder: "asc",
        },
      },
    },
  });

  if (
    !questionGroup ||
    !questionGroup.passage ||
    questionGroup.passageId !== passageId
  ) {
    notFound();
  }

  const initialQuestions = questionGroup.questions.map((question) => ({
    id: String(question.id),
    questionText: question.questionText,
    explanation: question.explanation ?? "",
    questionData: {
      ...(questionGroup.type === "matching_headings"
        ? {
            passageBlockId: getStringField(
              question.questionData,
              "passageBlockId",
            ),
          }
        : isSummaryType(questionGroup.type)
          ? {
              blankId: getStringField(question.questionData, "blankId"),
              alternativeAnswers: getAlternativeAnswers(question.questionData),
            }
          : isTypedQuestionType(questionGroup.type)
            ? {
                alternativeAnswers: getAlternativeAnswers(
                  question.questionData,
                ),
              }
            : {
                options: question.options.map((option) => ({
                  id: String(option.id),
                  label: option.label,
                  text: option.optionText,
                })),
              }),
      correctAnswer:
        typeof question.questionData === "object" &&
        question.questionData !== null &&
        !Array.isArray(question.questionData) &&
        "correctAnswer" in question.questionData &&
        typeof question.questionData.correctAnswer === "string"
          ? question.questionData.correctAnswer
          : "",
    },
  }));

  const questionData = questionGroup.questionData;

  const initialAllowReuse =
    typeof questionData === "object" &&
    questionData !== null &&
    !Array.isArray(questionData) &&
    "allowReuse" in questionData &&
    typeof questionData.allowReuse === "boolean"
      ? questionData.allowReuse
      : true;

  const initialHeadings =
    typeof questionData === "object" &&
    questionData !== null &&
    "headings" in questionData &&
    Array.isArray(questionData.headings)
      ? questionData.headings.filter(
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
        )
      : [];

  const initialPassageBlocks = Array.isArray(
    questionGroup.passage.contentBlocks,
  )
    ? questionGroup.passage.contentBlocks.filter(
        (block): block is PassageBlock =>
          typeof block === "object" &&
          block !== null &&
          "id" in block &&
          typeof block.id === "string" &&
          "label" in block &&
          typeof block.label === "string" &&
          "content" in block &&
          typeof block.content === "string",
      )
    : [];

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8">
        <p className="text-sm text-gray-500">
          Admin / Passages / Edit Question Group
        </p>

        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900">
          Edit Question Group
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          {questionGroup.passage.title}
        </p>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <QuestionGroupForm
          action={updateQuestionGroup.bind(null, questionGroup.id)}
          type={questionGroup.type}
          submitLabel="Save changes"
          initialQuestions={initialQuestions}
          initialHeadings={initialHeadings}
          initialWordBank={getOptionList(questionData, "wordBank")}
          cancelHref={`/admin/passages/${passageId}`}
          initialTemplateText={getStringField(questionData, "templateText")}
          initialAllowReuse={initialAllowReuse}
          initialInstructions={questionGroup.instructions}
          initialSortOrder={questionGroup.sortOrder}
          initialPassageBlocks={initialPassageBlocks}
        />
      </section>
    </main>
  );
}
