import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Validate that a URL path is strictly a relative same-origin path, preventing open redirects
 * and javascript: / data: pseudo-protocol injection.
 */
export function safeRelativePath(url: string | null | undefined): string | undefined {
  if (!url || typeof url !== "string") return undefined;
  const trimmed = url.trim();
  // Must start with a single '/' and cannot start with '//' (protocol-relative) or '/\'
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return undefined;
  }
  // Disallow control characters
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

