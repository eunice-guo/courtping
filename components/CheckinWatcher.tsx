"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { haversine } from "@/lib/geolocation";
import { MURRAY_PARK } from "@/lib/types";

type Phase = "idle" | "checked_in";

const POLL_MS = 10_000;
const COURT = {
  lat: MURRAY_PARK.latitude,
  lng: MURRAY_PARK.longitude,
  radius: MURRAY_PARK.radius_meters,
};

export function CheckinWatcher({ userId }: { userId: string }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [courtId, setCourtId] = useState<string | null>(null);
  const [courtError, setCourtError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const sessionIdRef = useRef<string | null>(null);
  const inFlightRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const supabase = createClient();
      const { data: court, error: courtErr } = await supabase
        .from("courts")
        .select("id")
        .limit(1)
        .maybeSingle();
      if (cancelled) return;
      if (courtErr) {
        setCourtError(`courts query failed: ${courtErr.message}`);
        return;
      }
      if (!court) {
        setCourtError("No court row. Run seed INSERT in Supabase.");
        return;
      }
      setCourtId(court.id);

      const { data: open } = await supabase
        .from("sessions")
        .select("id")
        .eq("user_id", userId)
        .is("ended_at", null)
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (cancelled) return;
      if (open?.id) {
        sessionIdRef.current = open.id;
        setPhase("checked_in");
      }
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const startSession = useCallback(async () => {
    if (!courtId) return;
    if (inFlightRef.current || sessionIdRef.current) return;
    inFlightRef.current = true;
    setBusy(true);
    setActionError(null);
    try {
      const supabase = createClient();
      const { data: existing } = await supabase
        .from("sessions")
        .select("id")
        .eq("user_id", userId)
        .is("ended_at", null)
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (existing?.id) {
        sessionIdRef.current = existing.id;
        await supabase
          .from("presence")
          .upsert(
            {
              user_id: userId,
              court_id: courtId,
              session_id: existing.id,
            },
            { onConflict: "user_id" },
          );
        setPhase("checked_in");
        return;
      }
      const { data, error } = await supabase
        .from("sessions")
        .insert({ user_id: userId, court_id: courtId })
        .select("id")
        .single();
      if (error || !data) {
        setActionError(`Check-in failed: ${error?.message ?? "unknown"}`);
        return;
      }
      sessionIdRef.current = data.id;
      const { error: presErr } = await supabase.from("presence").upsert(
        {
          user_id: userId,
          court_id: courtId,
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
  }, [userId, courtId]);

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
      setPhase("idle");
    } finally {
      inFlightRef.current = false;
      setBusy(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!courtId || !ready) return;
    if (!("geolocation" in navigator)) {
      setPermissionError("Geolocation not supported.");
      return;
    }

    let cancelled = false;

    function tick() {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (cancelled) return;
          const dist = haversine(
            { lat: pos.coords.latitude, lng: pos.coords.longitude },
            COURT,
          );
          setDistance(dist);
          const inside = dist <= COURT.radius;
          if (inside && !sessionIdRef.current && !inFlightRef.current) {
            void startSession();
          } else if (!inside && sessionIdRef.current && !inFlightRef.current) {
            void endSession();
          }
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            setPermissionError(
              "Location permission denied — grant access or use manual check-in.",
            );
          }
        },
        { enableHighAccuracy: true, maximumAge: 5_000, timeout: 15_000 },
      );
    }

    tick();
    const id = setInterval(tick, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [courtId, ready, startSession, endSession]);

  const isCheckedIn = phase === "checked_in";
  const distanceLabel =
    distance === null
      ? "—"
      : distance < 1000
        ? `${Math.round(distance)} m`
        : `${(distance / 1000).toFixed(1)} km`;

  return (
    <div className="space-y-3">
      {courtError && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800">
          ⚠ {courtError}
        </div>
      )}
      {actionError && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800">
          ⚠ {actionError}
        </div>
      )}
      {permissionError && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
          {permissionError}
        </div>
      )}

      {isCheckedIn ? (
        <div className="rounded-xl bg-emerald-500 p-3 text-sm font-semibold text-white flex items-center justify-between">
          <span>🎾 Checked in at Murray Park</span>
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
            <span>Distance to court</span>
            <span className="font-mono">{distanceLabel}</span>
          </div>
          <button
            onClick={() => void startSession()}
            disabled={busy || !courtId || !ready}
            className="w-full rounded-lg bg-zinc-900 text-white py-2.5 text-sm font-semibold active:scale-[0.99] transition disabled:opacity-50"
          >
            {busy ? "…" : !ready ? "Loading…" : "Check in manually"}
          </button>
          <p className="text-[11px] text-zinc-400 text-center">
            Auto check-in the moment you enter the 50m radius
          </p>
        </div>
      )}
    </div>
  );
}
