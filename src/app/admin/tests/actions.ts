"use server";

import "dotenv/config";
import { revalidatePath } from "next/cache";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({ adapter });

export type TestActionState = {
  success: boolean;
  message: string;
};

export async function createTest(
  _previousState: TestActionState,
  formData: FormData,
): Promise<TestActionState> {
  const bookId = Number(formData.get("bookId"));
  const name = formData.get("name")?.toString().trim();
  const description = formData.get("description")?.toString().trim();

  if (!bookId) {
    return {
      success: false,
      message: "Please select a book.",
    };
  }

  if (!name) {
    return {
      success: false,
      message: "Test name is required.",
    };
  }

  try {
    await prisma.test.create({
      data: {
        bookId,
        name,
        description: description || null,
      },
    });

    revalidatePath("/admin/tests");

    return {
      success: true,
      message: "Test created successfully.",
    };
  } catch (error) {
    console.error("Failed to create test:", error);

    return {
      success: false,
      message: "Failed to create test. Please try again.",
    };
  }
}

export async function updateTest(
  id: number,
  _previousState: TestActionState,
  formData: FormData,
): Promise<TestActionState> {
  const bookId = Number(formData.get("bookId"));
  const name = formData.get("name")?.toString().trim();
  const description = formData.get("description")?.toString().trim();

  if (!bookId) {
    return {
      success: false,
      message: "Please select a book.",
    };
  }

  if (!name) {
    return {
      success: false,
      message: "Test name is required.",
    };
  }

  try {
    await prisma.test.update({
      where: {
        id,
      },
      data: {
        bookId,
        name,
        description: description || null,
      },
    });

    revalidatePath("/admin/tests");
    revalidatePath(`/admin/tests/${id}`);

    return {
      success: true,
      message: "Changes saved successfully.",
    };
  } catch (error) {
    console.error("Failed to update test:", error);

    return {
      success: false,
      message: "Failed to update test. Please try again.",
    };
  }
}

export async function deleteTest(id: number): Promise<TestActionState> {
  try {
    await prisma.test.delete({
      where: {
        id,
      },
    });

    revalidatePath("/admin/tests");

    return {
      success: true,
      message: "Test deleted successfully.",
    };
  } catch (error) {
    console.error("Failed to delete test:", error);

    return {
      success: false,
      message:
        "Failed to delete test. It may still contain passages or attempts.",
    };
  }
}
