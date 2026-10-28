-- AlterTable
ALTER TABLE "question_groups" ADD COLUMN     "listening_section_id" INTEGER,
ALTER COLUMN "passage_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "tests" ADD COLUMN     "module" TEXT NOT NULL DEFAULT 'reading';

-- CreateTable
CREATE TABLE "listening_sections" (
    "id" SERIAL NOT NULL,
    "test_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "audio_url" TEXT NOT NULL,
    "audio_duration_seconds" INTEGER,
    "sort_order" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "listening_sections_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "listening_sections_test_id_idx" ON "listening_sections"("test_id");

-- CreateIndex
CREATE INDEX "question_groups_listening_section_id_idx" ON "question_groups"("listening_section_id");

-- AddForeignKey
ALTER TABLE "listening_sections" ADD CONSTRAINT "listening_sections_test_id_fkey" FOREIGN KEY ("test_id") REFERENCES "tests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_groups" ADD CONSTRAINT "question_groups_listening_section_id_fkey" FOREIGN KEY ("listening_section_id") REFERENCES "listening_sections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- A question group belongs to exactly one parent: a Reading passage or a Listening section.
ALTER TABLE "question_groups" ADD CONSTRAINT "question_groups_exactly_one_parent" CHECK (num_nonnulls("passage_id", "listening_section_id") = 1);
