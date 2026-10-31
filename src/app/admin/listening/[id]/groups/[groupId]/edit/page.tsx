import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  updateListeningFormGroup,
  updateListeningMatchingGroup,
  updateListeningMcGroup,
  updateListeningMsGroup,
  updateListeningNoteGroup,
} from "@/features/listening/admin-actions";
import ListeningFormGroupForm from "@/features/listening/components/ListeningFormGroupForm";
import ListeningGroupForm from "@/features/listening/components/ListeningGroupForm";
import ListeningMatchingGroupForm from "@/features/listening/components/ListeningMatchingGroupForm";
import ListeningMsGroupForm from "@/features/listening/components/ListeningMsGroupForm";
import ListeningNoteGroupForm from "@/features/listening/components/ListeningNoteGroupForm";
import { readAcceptedAnswers } from "@/features/listening/grading";
import { readBlankId, readNoteGroupData } from "@/features/listening/notes";
import {
  LISTENING_FORM_TYPE,
  LISTENING_MATCHING_TYPE,
  LISTENING_MC_TYPE,
  LISTENING_MS_TYPE,
  LISTENING_NOTE_TYPE,
  readFormGroupData,
  readMatchingCorrectAnswer,
  readMatchingGroupData,
} from "@/features/listening/schemas";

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
    group.listeningSectionId !== sectionId ||
    (group.type !== LISTENING_MC_TYPE &&
      group.type !== LISTENING_MS_TYPE &&
      group.type !== LISTENING_NOTE_TYPE &&
      group.type !== LISTENING_MATCHING_TYPE &&
      group.type !== LISTENING_FORM_TYPE)
  ) {
    notFound();
  }

  const isForm = group.type === LISTENING_FORM_TYPE;
  const isMultipleSelect = group.type === LISTENING_MS_TYPE;
  const isNote = group.type === LISTENING_NOTE_TYPE;
  const isMatching = group.type === LISTENING_MATCHING_TYPE;
  const matchingData = readMatchingGroupData(group.questionData);
  const noteData = readNoteGroupData(group.questionData);
  const formData = readFormGroupData(group.questionData);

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
        {isForm ? (
          <ListeningFormGroupForm
            action={updateListeningFormGroup.bind(null, group.id)}
            initialInstructions={group.instructions}
            initialFormTitle={formData.formTitle}
            initialWordLimit={formData.wordLimit}
            initialSortOrder={group.sortOrder}
            initialFields={group.questions.map((question) => {
              const [correctAnswer = "", ...alternatives] = readAcceptedAnswers(
                question.questionData,
              );

              return {
                key: String(question.id),
                fieldLabel: question.questionText,
                correctAnswer,
                alternativeAnswers: alternatives.join("\n"),
                explanation: question.explanation ?? "",
              };
            })}
            submitLabel="Save changes"
          />
        ) : isMatching ? (
          <ListeningMatchingGroupForm
            action={updateListeningMatchingGroup.bind(null, group.id)}
            initialInstructions={group.instructions}
            initialOptionsTitle={matchingData.optionsTitle}
            initialAllowReuse={matchingData.allowReuse}
            initialSortOrder={group.sortOrder}
            initialOptions={matchingData.options}
            initialItems={group.questions.map((question) => ({
              key: String(question.id),
              text: question.questionText,
              correctAnswer: readMatchingCorrectAnswer(question.questionData),
              explanation: question.explanation ?? "",
            }))}
            submitLabel="Save changes"
          />
        ) : isNote ? (
          <ListeningNoteGroupForm
            action={updateListeningNoteGroup.bind(null, group.id)}
            initialInstructions={group.instructions}
            initialTitle={noteData.title}
            initialWordLimit={noteData.wordLimit}
            initialSortOrder={group.sortOrder}
            initialSections={noteData.sections.map((section, index) => ({
              key: String(index),
              heading: section.heading,
              bulletsText: section.bullets.join("\n"),
            }))}
            initialAnswers={Object.fromEntries(
              group.questions.map((question) => {
                const [correctAnswer = "", ...alternatives] = readAcceptedAnswers(
                  question.questionData,
                );

                return [
                  readBlankId(question.questionData),
                  {
                    correctAnswer,
                    alternativeAnswers: alternatives.join("\n"),
                    explanation: question.explanation ?? "",
                  },
                ];
              }),
            )}
            submitLabel="Save changes"
          />
        ) : isMultipleSelect ? (
          <ListeningMsGroupForm
            action={updateListeningMsGroup.bind(null, group.id)}
            initialInstructions={group.instructions}
            initialSortOrder={group.sortOrder}
            initialQuestions={group.questions.map((question) => ({
              key: String(question.id),
              questionText: question.questionText,
              explanation: question.explanation ?? "",
              options: question.options.map((option) => ({
                label: option.label,
                text: option.optionText,
              })),
              correctAnswers: question.options
                .filter((option) => option.isCorrect)
                .map((option) => option.label),
            }))}
            submitLabel="Save changes"
          />
        ) : (
          <ListeningGroupForm
            action={updateListeningMcGroup.bind(null, group.id)}
            initialInstructions={group.instructions}
            initialSortOrder={group.sortOrder}
            initialQuestions={initialQuestions}
            submitLabel="Save changes"
          />
        )}
      </section>
    </main>
  );
}
