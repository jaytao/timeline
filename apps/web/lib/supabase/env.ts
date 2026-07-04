// Next.js only inlines NEXT_PUBLIC_* vars into the browser bundle when it can
// statically see `process.env.NEXT_PUBLIC_X` written literally - a dynamic
// `process.env[name]` lookup (even for a NEXT_PUBLIC_ var) is invisible to
// that build-time replacement and evaluates to undefined in the browser.
// These two must stay as direct, static references.

export function supabaseUrl(): string {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!value) throw new Error("Missing required env var: NEXT_PUBLIC_SUPABASE_URL");
  return value;
}

export function supabasePublishableKey(): string {
  const value = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!value) throw new Error("Missing required env var: NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  return value;
}
