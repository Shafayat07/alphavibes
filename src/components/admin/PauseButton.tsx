"use client";

import { useTransition } from "react";
import { Pause, Play } from "lucide-react";
import { toggleOrdersPaused } from "@/app/admin/_actions/settings";

export function PauseButton({ paused }: { paused: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      onClick={() => start(() => toggleOrdersPaused(!paused))}
      disabled={pending}
      className={paused ? "btn-accent" : "btn bg-sale text-white hover:opacity-90"}
    >
      {paused ? <><Play className="h-4 w-4" /> Resume ordering</> : <><Pause className="h-4 w-4" /> Pause orders (emergency)</>}
    </button>
  );
}
