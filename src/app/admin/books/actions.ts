"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

export type BookActionState = {
  success: boolean;
  message: string;
};

export async function createBook(
  _previousState: BookActionState,
  formData: FormData,
): Promise<BookActionState> {
  const name = formData.get("name")?.toString().trim();
  const description = formData.get("description")?.toString().trim();

  if (!name) {
    return {
      success: false,
      message: "Book name is required.",
    };
  }

  try {
    await prisma.book.create({
      data: {
        name,
        description: description || null,
      },
    });

    revalidatePath("/admin/books");

    return {
      success: true,
      message: "Book created successfully.",
    };
  } catch (error) {
    console.error("Failed to create book:", error);

    return {
      success: false,
      message: "Failed to create book. Please try again.",
    };
  }
}

export async function updateBook(
  id: number,
  _previousState: BookActionState,
  formData: FormData,
): Promise<BookActionState> {
  const name = formData.get("name")?.toString().trim();
  const description = formData.get("description")?.toString().trim();

  if (!name) {
    return {
      success: false,
      message: "Book name is required.",
    };
  }

  try {
    await prisma.book.update({
      where: {
        id,
      },
      data: {
        name,
        description: description || null,
      },
    });

    revalidatePath("/admin/books");
    revalidatePath(`/admin/books/${id}`);

    return {
      success: true,
      message: "Changes saved successfully.",
    };
  } catch (error) {
    console.error("Failed to update book:", error);

    return {
      success: false,
      message: "Failed to save changes. Please try again.",
    };
  }
}

export async function deleteBook(id: number): Promise<BookActionState> {
  try {
    await prisma.book.delete({
      where: {
        id,
      },
    });
    revalidatePath("/admin/books");

    return {
      success: true,
      message: "Book deleted successfully.",
    };
  } catch (error) {
    console.error("Failed to delete book:", error);

    return {
      success: false,
      message: "Failed to delete book. Please try again.",
    };
  }
}
