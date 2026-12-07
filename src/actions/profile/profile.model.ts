import { and, eq, not } from "drizzle-orm";

import { db } from "@/db";
import { users } from "@/db/schema/auth";
import type { ProfileInput } from "./profile.types";

export async function findOtherUserByEmailInDb(email: string, userId: string) {
  return db.query.users.findFirst({
    columns: { id: true },
    where: and(eq(users.email, email), not(eq(users.id, userId))),
  });
}

export async function updateUserProfileInDb(
  userId: string,
  input: ProfileInput,
) {
  return db
    .update(users)
    .set({
      name: input.name,
      brandName: input.brandName,
      email: input.email,
      phone: input.phone ? input.phone.trim() : null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId));
}
