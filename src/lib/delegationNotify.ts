import "server-only";
import { Resend } from "resend";
import { createServiceClient } from "@/lib/supabase/serviceClient";
import { formatDueDate } from "@/lib/delegations";

// Emails a member when someone else assigns them a delegation task, so
// tasks reach people without a separate text. Called from createDelegation
// only AFTER the cookie-client insert succeeded (RLS already decided the
// caller may create it). The service client here reads exactly two things:
// the assignee's e_board_members row (name + profile_id) and that login's
// email from auth. It never writes.

export type NotifyResult = { sent: boolean; note: string | null };

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export async function emailAssignee(opts: {
  assigneeId: string;
  task: string;
  details: string | null;
  dueOn?: string | null;
  assignedBy: string | null;
}): Promise<NotifyResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  if (!apiKey || !from || !siteUrl) {
    console.error("delegation email skipped: RESEND_API_KEY, RESEND_FROM_EMAIL or NEXT_PUBLIC_SITE_URL is not set");
    return { sent: false, note: "email isn't set up on the server yet, so no email went out." };
  }

  let admin;
  try {
    admin = createServiceClient();
  } catch {
    return { sent: false, note: "email isn't set up on the server yet, so no email went out." };
  }

  const { data: member } = await admin
    .from("e_board_members")
    .select("name, profile_id")
    .eq("id", opts.assigneeId)
    .maybeSingle();
  if (!member) return { sent: false, note: null };
  const first = (member.name || "").split(" ")[0] || "there";
  if (!member.profile_id) {
    return { sent: false, note: `${member.name} isn't linked to a login on the Team page yet, so no email went out.` };
  }

  const { data: authUser } = await admin.auth.admin.getUserById(member.profile_id);
  const to = authUser?.user?.email;
  if (!to) return { sent: false, note: `${member.name} has no email on their login, so no email went out.` };

  const link = `${siteUrl}/eboard/delegation`;
  const by = opts.assignedBy ? ` from ${opts.assignedBy}` : "";
  const due = opts.dueOn ? `Due ${formatDueDate(opts.dueOn)}` : null;
  const subject = `New TMC task: ${opts.task}`.slice(0, 150);
  const text = [
    `Hey ${first},`,
    ``,
    `You've got a new task${by}:`,
    opts.task,
    due ?? "",
    opts.details ? `\n${opts.details}` : "",
    ``,
    `Open it here: ${link}`,
    ``,
    `The Music Creative`,
  ].join("\n");
  const html = `<p>Hey ${esc(first)},</p>
<p>You've got a new task${esc(by)}:</p>
<p style="font-size:16px"><strong>${esc(opts.task)}</strong></p>
${due ? `<p>${esc(due)}</p>` : ""}
${opts.details ? `<p style="white-space:pre-wrap">${esc(opts.details)}</p>` : ""}
<p><a href="${esc(link)}">Open the Delegation board</a></p>
<p>The Music Creative</p>`;

  const { error } = await new Resend(apiKey).emails.send({ from, to, subject, text, html });
  if (error) {
    console.error("delegation email failed:", error);
    return { sent: false, note: `the email to ${member.name} didn't send.` };
  }
  return { sent: true, note: null };
}
