"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { haversine } from "@/lib/geolocation";
import type { Court } from "@/lib/types";

type Phase = "idle" | "checked_in";
type PermState = "unknown" | "prompt" | "granted" | "denied";

const POLL_MS = 10_000;

export function CheckinWatcher({
  userId,
  courts,
}: {
  userId: string;
  courts: Court[];
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [permState, setPermState] = useState<PermState>("unknown");
  const [closestCourt, setClosestCourt] = useState<Court | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const sessionIdRef = useRef<string | null>(null);
  const sessionCourtRef = useRef<string | null>(null);
  const inFlightRef = useRef(false);
  const pollStartedRef = useRef(false);

  // Check existing session + geolocation permission on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (courts.length === 0) {
        setReady(true);
        return;
      }
      const supabase = createClient();
      const { data: open } = await supabase
        .from("sessions")
        .select("id, court_id")
        .eq("user_id", userId)
        .is("ended_at", null)
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (cancelled) return;
      if (open?.id) {
        sessionIdRef.current = open.id;
        sessionCourtRef.current = open.court_id;
        setPhase("checked_in");
      }
      setReady(true);

      // Geolocation permission query (not supported on iOS Safari <16)
      if (
        typeof navigator !== "undefined" &&
        "permissions" in navigator &&
        navigator.permissions?.query
      ) {
        try {
          const status = await navigator.permissions.query({
            name: "geolocation" as PermissionName,
          });
          if (cancelled) return;
          setPermState(status.state as PermState);
          status.onchange = () => setPermState(status.state as PermState);
        } catch {
          setPermState("prompt");
        }
      } else {
        setPermState("prompt");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, courts.length]);

  const startSession = useCallback(
    async (court: Court) => {
      if (inFlightRef.current || sessionIdRef.current) return;
      inFlightRef.current = true;
      setBusy(true);
      setActionError(null);
      try {
        const supabase = createClient();
        const { data: existing } = await supabase
          .from("sessions")
          .select("id, court_id")
          .eq("user_id", userId)
          .is("ended_at", null)
          .order("started_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (existing?.id) {
          sessionIdRef.current = existing.id;
          sessionCourtRef.current = existing.court_id;
          await supabase.from("presence").upsert(
            {
              user_id: userId,
              court_id: existing.court_id,
              session_id: existing.id,
            },
            { onConflict: "user_id" },
          );
          setPhase("checked_in");
          return;
        }
        const { data, error } = await supabase
          .from("sessions")
          .insert({ user_id: userId, court_id: court.id })
          .select("id")
          .single();
        if (error || !data) {
          setActionError(`Check-in failed: ${error?.message ?? "unknown"}`);
          return;
        }
        sessionIdRef.current = data.id;
        sessionCourtRef.current = court.id;
        const { error: presErr } = await supabase.from("presence").upsert(
          {
            user_id: userId,
            court_id: court.id,
            session_id: data.id,
          },
          { onConflict: "user_id" },
        );
        if (presErr) {
          setActionError(`Presence failed: ${presErr.message}`);
          return;
        }
        setPhase("checked_in");
      } finally {
        inFlightRef.current = false;
        setBusy(false);
      }
    },
    [userId],
  );

  const endSession = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setBusy(true);
    setActionError(null);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("sessions")
        .update({ ended_at: new Date().toISOString() })
        .eq("user_id", userId)
        .is("ended_at", null);
      if (error) {
        setActionError(`Check-out failed: ${error.message}`);
        return;
      }
      const { error: delErr } = await supabase
        .from("presence")
        .delete()
        .eq("user_id", userId);
      if (delErr) {
        setActionError(`Presence delete failed: ${delErr.message}`);
        return;
      }
      sessionIdRef.current = null;
      sessionCourtRef.current = null;
      setPhase("idle");
    } finally {
      inFlightRef.current = false;
      setBusy(false);
    }
  }, [userId]);

  const runTick = useCallback(() => {
    if (!("geolocation" in navigator) || courts.length === 0) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        let nearest: Court | null = null;
        let nearestDist = Infinity;
        let insideCourt: Court | null = null;
        for (const c of courts) {
          const d = haversine(
            { lat: pos.coords.latitude, lng: pos.coords.longitude },
            { lat: c.latitude, lng: c.longitude },
          );
          if (d < nearestDist) {
            nearestDist = d;
            nearest = c;
          }
          if (d <= c.radius_meters && !insideCourt) {
            insideCourt = c;
          }
        }
        setClosestCourt(nearest);
        setDistance(nearestDist);
        setPermState("granted");

        if (inFlightRef.current) return;
        if (insideCourt && !sessionIdRef.current) {
          void startSession(insideCourt);
        } else if (!insideCourt && sessionIdRef.current) {
          void endSession();
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) setPermState("denied");
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 15_000 },
    );
  }, [courts, startSession, endSession]);

  // Auto-poll once permission is granted
  useEffect(() => {
    if (!ready || courts.length === 0) return;
    if (permState !== "granted") return;
    if (pollStartedRef.current) return;
    pollStartedRef.current = true;
    runTick();
    const id = setInterval(runTick, POLL_MS);
    return () => {
      clearInterval(id);
      pollStartedRef.current = false;
    };
  }, [ready, permState, courts.length, runTick]);

  const isCheckedIn = phase === "checked_in";
  const checkedInCourt = isCheckedIn
    ? courts.find((c) => c.id === sessionCourtRef.current) ?? null
    : null;
  const distanceLabel =
    distance === null
      ? "—"
      : distance < 1000
        ? `${Math.round(distance)} m`
        : `${(distance / 1000).toFixed(1)} km`;

  const manualTarget = closestCourt ?? courts[0];

  return (
    <div className="space-y-3">
      {actionError && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800">
          ⚠ {actionError}
        </div>
      )}

      {permState === "denied" && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900 space-y-1">
          <p className="font-semibold">Location access is blocked.</p>
          <p className="text-xs leading-relaxed">
            iPhone: Settings → Apps → Safari (or Chrome) → Location → Allow. Then
            reload this page. Manual check-in still works below.
          </p>
        </div>
      )}

      {permState === "prompt" && (
        <div className="rounded-xl bg-white border border-zinc-200 shadow-sm p-3 space-y-2">
          <p className="text-sm text-zinc-700 font-medium">
            Enable location to auto check-in
          </p>
          <p className="text-[11px] text-zinc-500 leading-relaxed">
            We only check whether you&apos;re inside a court&apos;s 50m radius.
            Coordinates never leave your device.
          </p>
          <button
            onClick={runTick}
            className="w-full rounded-lg bg-emerald-500 text-white py-2.5 text-sm font-semibold active:scale-[0.99] transition"
          >
            Enable location
          </button>
        </div>
      )}

      {isCheckedIn ? (
        <div className="rounded-xl bg-emerald-500 p-3 text-sm font-semibold text-white flex items-center justify-between">
          <span>🎾 Checked in at {checkedInCourt?.name ?? "court"}</span>
          <button
            onClick={() => void endSession()}
            disabled={busy}
            className="text-xs bg-white/20 hover:bg-white/30 rounded-lg px-3 py-1.5 font-medium transition disabled:opacity-50"
          >
            Check out
          </button>
        </div>
      ) : (
        <div className="rounded-xl bg-white border border-zinc-200 shadow-sm p-3 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Nearest: {closestCourt?.name ?? "—"}</span>
            <span className="font-mono">{distanceLabel}</span>
          </div>
          <button
            onClick={() => manualTarget && void startSession(manualTarget)}
            disabled={busy || !ready || !manualTarget}
            className="w-full rounded-lg bg-zinc-900 text-white py-2.5 text-sm font-semibold active:scale-[0.99] transition disabled:opacity-50"
          >
            {busy
              ? "…"
              : !ready
                ? "Loading…"
                : `Check in at ${manualTarget?.name ?? "court"}`}
          </button>
          <p className="text-[11px] text-zinc-400 text-center">
            Auto check-in the moment you enter a court&apos;s 50m radius
          </p>
        </div>
      )}
    </div>
  );
}
