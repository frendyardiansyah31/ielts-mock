import Link from "next/link";

type EditQuestionGroupButtonProps = {
  passageId: number;
  groupId: number;
};

export default function EditQuestionGroupButton({
  passageId,
  groupId,
}: EditQuestionGroupButtonProps) {
  return (
    <Link
      href={`/admin/passages/${passageId}/groups/${groupId}/edit`}
      className="rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
    >
      Edit
    </Link>
  );
}
