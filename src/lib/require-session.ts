import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

export const getSession = cache(async () => {
  const reqHeaders = await headers();
  try {
    return await auth.api.getSession({ headers: reqHeaders });
  } catch (error) {
    console.warn(
      "[Auth] getSession initial attempt failed, retrying once:",
      (error as Error)?.message || error,
    );
    // Transient database connection timeouts or cold compute wakes recover on retry
    try {
      return await auth.api.getSession({ headers: reqHeaders });
    } catch (retryError) {
      console.error(
        "[Auth] getSession failed after retry:",
        (retryError as Error)?.message || retryError,
      );
      return null;
    }
  }
});

export const requireSession = cache(async () => {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  return session;
});
