/**
 * Clerk needs its secret key, which only production has. Preview deployments
 * and local API work run guest-only: Clerk is skipped and nobody is signed in.
 */
export function isClerkConfigured(): boolean {
  return Boolean(process.env.CLERK_SECRET_KEY);
}
