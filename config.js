// Fill these two in from Supabase: Project Settings → API (or "API Keys").
// Leave them empty to run in demo mode (data saved on this device only).
//
// These two values are SAFE to put in the page: the "anon" / "publishable" key is
// meant to be public, like a building's street address. What protects each
// person's data is the set of locks (Row Level Security) in supabase/schema.sql.
// NEVER paste the "service_role" or "secret" key here.
export const CONFIG = {
  SUPABASE_URL: "https://onvxsclqhqwmgiyrbdwb.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_DEn7QVJjH9vLYPkuQ4VOlw_CtywW2nA", // publishable key: public by design
  // Email sign-in link (HSH-15/57): turn on once Supabase sends mail through the free sender (see docs/email-sign-in.md).
  EMAIL_LINK: false,
  // Crash reports (HSH-73): on. Reports go to a private table through our own relay (see docs/crash-reports.md).
  CRASH_REPORTS: true,
};
