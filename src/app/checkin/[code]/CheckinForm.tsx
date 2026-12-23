"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { checkIn } from "./actions";

// Remembered on this device only, so returning members can check in with
// one tap. Never sent anywhere except the check-in action.
const STORAGE_KEY = "tmc_checkin_profile";
type Saved = { firstName: string; lastName: string; email: string; showOnLeaderboard: boolean };

const inputClass = "field";

export default function CheckinForm({ code, eventName }: { code: string; eventName: string }) {
  const [form, setForm] = useState<Saved>({ firstName: "", lastName: "", email: "", showOnLeaderboard: true });
  const [remembered, setRemembered] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ total: number; already: boolean } | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<Saved>;
        setForm((f) => ({ ...f, ...saved }));
        if (saved.firstName && saved.lastName) setRemembered(true);
      }
    } catch {
      // Storage blocked (private mode etc.) — just show the empty form.
    }
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setPending(true);
    try {
      const res = await checkIn({ code, ...form });
      if (res.error) return setError(res.error);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
      } catch {}
      setResult({ total: res.total ?? 1, already: !!res.already });
    } finally {
      setPending(false);
    }
  }

  function forget() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    setForm({ firstName: "", lastName: "", email: "", showOnLeaderboard: true });
    setRemembered(false);
  }

  if (result) {
    return (
      <div role="status" className="blue sheet">
        <p className="title-lg">{result.already ? "You already checked in." : "You're checked in."}</p>
        <p className="mt-3 text-lg">
          That&apos;s {result.total} event{result.total === 1 ? "" : "s"} for you this school year. Enjoy {eventName}.
        </p>
        <Link href="/leaderboard" className="key key-ivory mt-6">
          See the leaderboard
        </Link>
      </div>
    );
  }

  const set = (k: keyof Saved) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: k === "showOnLeaderboard" ? e.target.checked : e.target.value }));

  return (
    <form onSubmit={handleSubmit} className="paper sheet relative space-y-5">
      {remembered && (
        <p className="text-sm text-steel-light">
          Welcome back, {form.firstName}.{" "}
          <button type="button" onClick={forget} className="link">
            Not you?
          </button>
        </p>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label className="label">
          <span>First name</span>
          <input value={form.firstName} onChange={set("firstName")} required maxLength={50} autoComplete="given-name" className={inputClass} />
        </label>
        <label className="label">
          <span>Last name</span>
          <input value={form.lastName} onChange={set("lastName")} required maxLength={50} autoComplete="family-name" className={inputClass} />
        </label>
      </div>
      <label className="label">
        <span>FIU email (skip if you don&apos;t have one)</span>
        <input
          type="email"
          value={form.email}
          onChange={set("email")}
          placeholder="you@fiu.edu"
          autoComplete="email"
          className={inputClass}
        />
      </label>
      <label className="flex items-center gap-3 py-1">
        <input type="checkbox" checked={form.showOnLeaderboard} onChange={set("showOnLeaderboard")} className="h-5 w-5 shrink-0 accent-[#2436db]" />
        Show me on the leaderboard (first name + last initial only)
      </label>
      {error && <p role="alert" className="font-medium text-red-400">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="key w-full !min-h-14 text-lg"
      >
        {pending ? "Checking in..." : "Check in"}
      </button>
    </form>
  );
}
