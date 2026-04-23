"use client";

import dynamic from "next/dynamic";

export const HomeMap = dynamic(
  () => import("./CourtMap").then((m) => m.CourtMap),
  { ssr: false, loading: () => <div className="h-64 w-full bg-zinc-100" /> },
);
