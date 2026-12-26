export const env = {
  clerkKey: import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined,
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL as string | undefined,
  supabaseKey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined,
};

/** Accounts need all three. Without them the app runs in guest mode only. */
export const cloudConfigured = Boolean(env.clerkKey && env.supabaseUrl && env.supabaseKey);
