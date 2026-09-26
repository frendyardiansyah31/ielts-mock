import "dotenv/config";
import { notFound } from "next/navigation";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/client";
import QuestionGroupForm from "../../../QuestionGroupForm";
import { updateQuestionGroup } from "../../../../actions";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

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

  if (!questionGroup || questionGroup.passageId !== passageId) {
    notFound();
  }

  const initialQuestions = questionGroup.questions.map((question) => ({
    id: String(question.id),
    questionText: question.questionText,
    questionData: {
      options: question.options.map((option) => ({
        id: String(option.id),
        label: option.label,
        text: option.optionText,
      })),
      correctAnswer:
        typeof question.questionData === "object" &&
        question.questionData !== null &&
        "correctAnswer" in question.questionData &&
        typeof question.questionData.correctAnswer === "string"
          ? question.questionData.correctAnswer
          : "",
    },
  }));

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
          submitLabel="Save changes"
          initialQuestions={initialQuestions}
          initialInstructions={questionGroup.instructions}
          initialSortOrder={questionGroup.sortOrder}
        />
      </section>
    </main>
  );
}
