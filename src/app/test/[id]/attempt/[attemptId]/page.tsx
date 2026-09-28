import "dotenv/config";
import { notFound } from "next/navigation";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/client";
import ExamClient from "./ExamClient";
import ExamTimer from "./ExamTimer";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

type AttemptPageProps = {
  params: Promise<{
    id: string;
    attemptId: string;
  }>;
};

export default async function AttemptPage({ params }: AttemptPageProps) {
  const { id, attemptId } = await params;

  const testId = Number(id);
  const attemptIdNumber = Number(attemptId);

  if (Number.isNaN(testId) || Number.isNaN(attemptIdNumber)) {
    notFound();
  }

  const attempt = await prisma.attempt.findUnique({
    where: {
      id: attemptIdNumber,
    },
    include: {
      test: {
        include: {
          book: true,
          passages: {
            orderBy: {
              sortOrder: "asc",
            },
            include: {
              questionGroups: {
                orderBy: {
                  sortOrder: "asc",
                },
                include: {
                  questions: {
                    orderBy: {
                      sortOrder: "asc",
                    },
                    include: {
                      options: {
                        orderBy: {
                          sortOrder: "asc",
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!attempt || attempt.testId !== testId) {
    notFound();
  }

  return (
    <ExamClient
      attemptId={attempt.id}
      expiresAt={attempt.expiresAt.toISOString()}
      passages={attempt.test.passages}
    />
  );
}
