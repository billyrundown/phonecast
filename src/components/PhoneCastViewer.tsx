"use client";

import { useEffect, useState } from "react";
import { Go2rtcPlayer } from "./Go2rtcPlayer";

type StreamStatus = "offline" | "waiting" | "streaming";

const STATUS_LABELS: Record<StreamStatus, string> = {
  offline: "Services offline",
  waiting: "Waiting for AirPlay",
  streaming: "Live",
};

const STATUS_STYLES: Record<StreamStatus, string> = {
  offline: "bg-red-500/15 text-red-700 ring-red-500/30",
  waiting: "bg-amber-500/15 text-amber-800 ring-amber-500/30",
  streaming: "bg-emerald-500/15 text-emerald-800 ring-emerald-500/30",
};

export function PhoneCastViewer() {
  const [servicesOnline, setServicesOnline] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const status: StreamStatus = !servicesOnline
    ? "offline"
    : isPlaying
      ? "streaming"
      : "waiting";

  useEffect(() => {
    let cancelled = false;

    const checkServices = async () => {
      try {
        const response = await fetch("/api/stream-status", { cache: "no-store" });
        if (cancelled) return;

        if (!response.ok) {
          setServicesOnline(false);
          setIsPlaying(false);
          return;
        }

        await response.json();
        if (!cancelled) setServicesOnline(true);
      } catch {
        if (!cancelled) {
          setServicesOnline(false);
          setIsPlaying(false);
        }
      }
    };

    const interval = window.setInterval(() => {
      void checkServices();
    }, 2000);
    const initial = window.setTimeout(() => {
      void checkServices();
    }, 0);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.clearTimeout(initial);
    };
  }, []);

  return (
    <div className="mx-auto flex min-h-full w-full max-w-5xl flex-col gap-8 px-6 py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-zinc-500">
            PhoneCast
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950">
            AirPlay to Browser Mirror
          </h1>
          <p className="mt-2 max-w-2xl text-base text-zinc-600">
            Mirror your iPhone screen into this browser window over your local
            Wi‑Fi network.
          </p>
        </div>
        <span
          className={`inline-flex w-fit items-center rounded-full px-3 py-1 text-sm font-medium ring-1 ring-inset ${STATUS_STYLES[status]}`}
        >
          {STATUS_LABELS[status]}
        </span>
      </header>

      <section className="overflow-hidden rounded-3xl border border-zinc-200 bg-black shadow-xl shadow-zinc-200/60">
        <div className="relative aspect-[9/16] w-full bg-zinc-950 sm:aspect-video">
          {servicesOnline ? (
            <>
              <Go2rtcPlayer
                className="h-full w-full object-contain"
                onPlaying={() => setIsPlaying(true)}
                onStopped={() => setIsPlaying(false)}
              />
              {!isPlaying && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-zinc-950/80 px-8 text-center text-zinc-300">
                  <p className="text-lg font-medium text-white">
                    Ready for your iPhone
                  </p>
                  <p className="max-w-md text-sm text-zinc-400">
                    On your iPhone: open Control Center, tap Screen Mirroring,
                    then choose <strong className="text-white">PhoneCast</strong>.
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-4 px-8 text-center text-zinc-300">
              <p className="text-lg font-medium text-white">
                Start PhoneCast services first
              </p>
              <p className="max-w-md text-sm text-zinc-400">
                Run <code className="rounded bg-zinc-900 px-2 py-1">npm run dev</code>{" "}
                in the project folder. If this is your first time, run{" "}
                <code className="rounded bg-zinc-900 px-2 py-1">npm run setup</code>{" "}
                once to install UxPlay and go2rtc.
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="grid gap-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-6 sm:grid-cols-3">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">1. Same Wi‑Fi</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Your Mac and iPhone must be on the same network.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">2. AirPlay</h2>
          <p className="mt-1 text-sm text-zinc-600">
            Select <strong>PhoneCast</strong> from Screen Mirroring on your phone.
          </p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">3. Watch here</h2>
          <p className="mt-1 text-sm text-zinc-600">
            The live mirror appears in this page within a few seconds.
          </p>
        </div>
      </section>
    </div>
  );
}
