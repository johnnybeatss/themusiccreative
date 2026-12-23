import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// Elevated access — bypasses Row Level Security entirely. Only for
// server-to-server jobs that run with no logged-in user/session, e.g. the
// weekly email cron route (src/app/api/cron/weekly-email-draft/route.ts).
//
// Never import this into anything a browser request can reach (a Server
// Action, a normal route handler hit by a client fetch, etc.) — those
// should keep using the cookie-based client from ./server.ts so RLS still
// applies. This mirrors why scripts/dev-login-link.mjs uses the service
// role key directly instead of a session.
//
// Deliberate exceptions (each validates every input itself before writing):
//   * src/app/checkin/[code]/actions.ts — check-ins have no public
//     RLS policies, so they can ONLY be written through that action.
//   * src/lib/delegationNotify.ts — reads one assignee's member row and
//     login email to send a task email, only after the RLS-checked insert
//     in delegation/actions.ts createDelegation succeeded. Read-only.
//   * src/lib/sendClubEmail.ts: after a form has saved, counts earlier
//     sign-ups from the same address so nobody gets emailed twice. Read-only.
//   * src/lib/qrLinks.ts and src/app/go/[code]: look up a QR code and add one
//     row to qr_hits, which has no public policies so counts can't be faked.
//   * src/lib/instagram/autoReply.ts — Instagram DM bot. Only reached from
//     src/app/api/instagram/webhook after Meta's HMAC signature is verified.
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY"
    );
  }
  return createSupabaseClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
