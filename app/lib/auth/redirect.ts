export function safeRedirectPath(value: string | null, fallback = "/"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\\\s\x00-\x1f]/.test(value)) {
    return fallback;
  }
  // Encoded slashes/backslashes can be normalized into an external destination.
  if (/%(?:2f|5c|0[0-9a-f]|1[0-9a-f])/i.test(value)) return fallback;
  return value;
}
