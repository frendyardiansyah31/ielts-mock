/*
  Warnings:

  - You are about to drop the column `contentBlocks` on the `passages` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "passages" DROP COLUMN "contentBlocks",
ADD COLUMN     "content_blocks" JSONB;
