"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const err = params.get("error");
    if (err) {
      setStatus("error");
      setErrorMsg(decodeURIComponent(err));
    }
  }, [params]);

  async function handleGoogle() {
    const supabase = createClient();
    const origin = window.location.origin;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${origin}/auth/callback` },
    });
    if (error) {
      setStatus("error");
      setErrorMsg(error.message);
    }
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    const supabase = createClient();
    const origin = window.location.origin;
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${origin}/auth/callback` },
    });
    if (error) {
      setStatus("error");
      setErrorMsg(error.message);
      return;
    }
    setStatus("sent");
  }

  return (
    <div className="w-full max-w-sm space-y-8">
      <div className="text-center space-y-2">
        <div className="text-5xl">🎾</div>
        <h1 className="text-2xl font-bold text-zinc-900">CourtPing</h1>
        <p className="text-sm text-zinc-500">
          Track every session. Zero effort.
        </p>
      </div>

      <button
        onClick={handleGoogle}
        className="w-full rounded-xl bg-white border border-zinc-200 py-3 text-sm font-medium text-zinc-900 shadow-sm active:scale-[0.99] transition"
      >
        Continue with Google
      </button>

      <div className="flex items-center gap-3 text-xs text-zinc-400">
        <div className="h-px flex-1 bg-zinc-200" />
        or
        <div className="h-px flex-1 bg-zinc-200" />
      </div>

      <form onSubmit={handleMagicLink} className="space-y-3">
        <input
          type="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm focus:outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          disabled={status === "sending"}
          className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-semibold text-white active:scale-[0.99] transition disabled:opacity-50"
        >
          {status === "sending" ? "Sending…" : "Send magic link"}
        </button>
      </form>

      {status === "sent" && (
        <p className="text-center text-sm text-emerald-600">
          Check your inbox for the sign-in link.
        </p>
      )}
      {status === "error" && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-center text-xs text-red-700 break-words">
          {errorMsg}
        </div>
      )}

      <p className="text-center text-xs text-zinc-400 leading-relaxed">
        We only detect when you arrive and leave a tennis court.
        <br />
        Your location stays on your device.
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-[#FAFAFA]">
      <Suspense fallback={<div className="text-sm text-zinc-400">Loading…</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
