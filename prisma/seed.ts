import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...");

  // 1. Clean existing data
  await prisma.book.deleteMany();

  // 2. Create Book
  const book = await prisma.book.create({
    data: {
      name: "Cambridge IELTS 18",
      description: "Official Cambridge IELTS Academic Practice Tests",
    },
  });

  // 3. Create Test
  const test = await prisma.test.create({
    data: {
      bookId: book.id,
      name: "Reading Test 1",
      description: "Academic Reading 60 Minutes",
    },
  });

  // 4. Create Passage 1
  const passage1 = await prisma.passage.create({
    data: {
      testId: test.id,
      title: "Urban Farming in Modern Cities",
      content: `Urban agriculture is the practice of cultivating, processing, and distributing food in or around urban areas. It can also involve animal husbandry, aquaculture, agroforestry, urban beekeeping, and horticulture. These activities occur in peri-urban areas as well, and peri-urban agriculture may have different characteristics. Urban agriculture can reflect varying levels of economic and social development.`,
      sortOrder: 1,
    },
  });

  // 5. Create Question Group (Multiple Choice)
  const qGroup = await prisma.questionGroup.create({
    data: {
      passageId: passage1.id,
      type: "multiple_choice",
      instructions: "Choose the correct letter, A, B, C, or D.",
      sortOrder: 1,
    },
  });

  // 6. Create 1 Sample Multiple Choice Question (Bisa di-loop nanti sampai 40)
  await prisma.question.create({
    data: {
      questionGroupId: qGroup.id,
      questionText:
        "What is the main focus of urban agriculture according to the passage?",
      explanation:
        "Paragraph 1 explicitly mentions cultivating, processing, and distributing food in urban areas.",
      sortOrder: 1,
      options: {
        create: [
          {
            label: "A",
            optionText: "Strictly rural food production",
            isCorrect: false,
            sortOrder: 1,
          },
          {
            label: "B",
            optionText: "Cultivating and distributing food within urban areas",
            isCorrect: true,
            sortOrder: 2,
          },
          {
            label: "C",
            optionText: "Replacing all industrial agriculture",
            isCorrect: false,
            sortOrder: 3,
          },
          {
            label: "D",
            optionText: "Importing food from peri-urban regions",
            isCorrect: false,
            sortOrder: 4,
          },
        ],
      },
    },
  });

  console.log("✅ Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
