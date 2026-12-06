"use server";

import { revalidatePath } from "next/cache";
import { and, eq, not } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { users } from "@/db/schema/auth";
import { requireSession } from "@/lib/require-session";

const profileSchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(200),
  brandName: z.string().trim().min(1, "Brand name is required.").max(200),
  email: z.string().trim().email("Please enter a valid email address.").max(320),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number is too long.")
    .optional()
    .or(z.literal("")),
});

export type ProfileFormState = {
  success?: boolean;
  message?: string;
  error?: string;
};

export async function updateProfileAction(
  _: ProfileFormState,
  formData: FormData
): Promise<ProfileFormState> {
  const session = await requireSession();

  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    brandName: formData.get("brandName"),
    email: formData.get("email"),
    phone: formData.get("phone") || "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  const { name, brandName, email, phone } = parsed.data;

  try {
    // Check if new email is taken by another user
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, email), not(eq(users.id, session.user.id))))
      .limit(1);

    if (existing) {
      return { error: "An account with this email address already exists." };
    }

    await db
      .update(users)
      .set({
        name,
        brandName,
        email,
        phone: phone ? phone.trim() : null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, session.user.id));

    revalidatePath("/", "layout");
    revalidatePath("/profile");
    revalidatePath("/dashboard");
    revalidatePath("/daily-tracker");

    return { success: true, message: "Profile details updated successfully." };
  } catch (err) {
    console.error("Failed to update profile:", err);
    return { error: "Failed to update profile. Please try again." };
  }
}
