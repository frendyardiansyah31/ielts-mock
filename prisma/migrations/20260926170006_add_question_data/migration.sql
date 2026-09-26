-- DropForeignKey
ALTER TABLE "passages" DROP CONSTRAINT "passages_test_id_fkey";

-- AlterTable
ALTER TABLE "questions" ADD COLUMN     "questionData" JSONB;

-- AddForeignKey
ALTER TABLE "passages" ADD CONSTRAINT "passages_test_id_fkey" FOREIGN KEY ("test_id") REFERENCES "tests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
