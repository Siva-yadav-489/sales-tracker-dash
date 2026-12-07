"use server";

import { revalidatePath } from "next/cache";

import { requireSession } from "@/lib/require-session";
import {
  findOtherUserByEmailInDb,
  updateUserProfileInDb,
} from "./profile.model";
import { profileSchema, type ProfileFormState } from "./profile.types";

export async function updateProfileAction(
  _: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const session = await requireSession();

  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    brandName: formData.get("brandName"),
    email: formData.get("email"),
    phone: formData.get("phone") || "",
  });

  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  try {
    const existing = await findOtherUserByEmailInDb(
      parsed.data.email,
      session.user.id,
    );

    if (existing) {
      return {
        success: false,
        error: "An account with this email address already exists.",
      };
    }

    await updateUserProfileInDb(session.user.id, parsed.data);

    revalidatePath("/", "layout");
    revalidatePath("/profile");
    revalidatePath("/dashboard");
    revalidatePath("/daily-tracker");

    return {
      success: true,
      data: { message: "Profile details updated successfully." },
    };
  } catch (err) {
    console.error("Failed to update profile:", err);
    return {
      success: false,
      error: "Failed to update profile. Please try again.",
    };
  }
}
