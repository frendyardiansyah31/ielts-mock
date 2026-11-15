import { IBM_Plex_Mono, IBM_Plex_Sans, Inter, JetBrains_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ExamClient from "./ExamClient";
import ListeningExamClient from "@/features/listening/components/ListeningExamClient";
import { getListeningExam } from "@/features/listening/queries";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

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

  const attemptModule = await prisma.attempt.findUnique({
    where: { id: attemptIdNumber },
    select: { testId: true, test: { select: { module: true } } },
  });

  if (attemptModule?.test.module === "listening") {
    const exam = await getListeningExam(testId, attemptIdNumber);

    if (!exam) {
      notFound();
    }

    return (
      <div className={`${plexSans.variable} ${plexMono.variable}`}>
        <ListeningExamClient exam={exam} />
      </div>
    );
  }

  const attempt = await prisma.attempt.findUnique({
    where: {
      id: attemptIdNumber,
    },
    include: {
      user: true,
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
    <div className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200"
        precedence="default"
      />

      <ExamClient
        attemptId={attempt.id}
        expiresAt={attempt.expiresAt.toISOString()}
        testName={attempt.test.name}
        candidateName={attempt.user?.name ?? "Guest Candidate"}
        candidateId={String(attempt.userId ?? attempt.id).padStart(6, "0")}
        passages={attempt.test.passages}
      />
    </div>
  );
}
