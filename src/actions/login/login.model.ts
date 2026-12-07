import { eq } from "drizzle-orm";

import { db } from "@/db";
import { users } from "@/db/schema/auth";
import { auth } from "@/lib/auth";

export async function findUserByEmailInDb(email: string) {
  return db.query.users.findFirst({
    where: eq(users.email, email),
  });
}

export async function signInDemoUserInAuth(
  email: string,
  password: string,
  requestHeaders: Headers,
) {
  return auth.api.signInEmail({
    body: {
      email,
      password,
    },
    headers: requestHeaders,
  });
}
