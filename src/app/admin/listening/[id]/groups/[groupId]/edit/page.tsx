import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { updateListeningMcGroup } from "@/features/listening/admin-actions";
import ListeningGroupForm from "@/features/listening/components/ListeningGroupForm";

type EditListeningGroupPageProps = {
  params: Promise<{ id: string; groupId: string }>;
};

export default async function EditListeningGroupPage({
  params,
}: EditListeningGroupPageProps) {
  const { id, groupId } = await params;
  const sectionId = Number(id);
  const questionGroupId = Number(groupId);

  if (!Number.isInteger(sectionId) || !Number.isInteger(questionGroupId)) {
    notFound();
  }

  const group = await prisma.questionGroup.findUnique({
    where: { id: questionGroupId },
    include: {
      listeningSection: true,
      questions: {
        orderBy: { sortOrder: "asc" },
        include: { options: { orderBy: { sortOrder: "asc" } } },
      },
    },
  });

  if (
    !group ||
    !group.listeningSection ||
    group.listeningSectionId !== sectionId
  ) {
    notFound();
  }

  const initialQuestions = group.questions.map((question) => ({
    key: String(question.id),
    questionText: question.questionText,
    explanation: question.explanation ?? "",
    options: question.options.map((option) => ({
      label: option.label,
      text: option.optionText,
    })),
    correctAnswer:
      question.options.find((option) => option.isCorrect)?.label ?? "",
  }));

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="mb-8">
        <p className="text-sm text-gray-500">
          Admin / Listening / Question Groups / Edit
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900">
          Edit Question Group
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {group.listeningSection.title}
        </p>
        <a
          href={`/admin/listening/${sectionId}`}
          className="mt-2 inline-block text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          Back to section
        </a>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <ListeningGroupForm
          action={updateListeningMcGroup.bind(null, group.id)}
          initialInstructions={group.instructions}
          initialSortOrder={group.sortOrder}
          initialQuestions={initialQuestions}
          submitLabel="Save changes"
        />
      </section>
    </main>
  );
}
