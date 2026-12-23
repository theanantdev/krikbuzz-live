import type { Match } from "@krikbuzz/shared";
import { IconClock, IconMapPin, IconCloudRain } from "@tabler/icons-react";
import Link from "next/link";
interface MatchCardProps {
  match: Match;
  detailBasePath?: string | null;
}

export default function MatchCard({ match, detailBasePath }: MatchCardProps) {
  const isLive = match.status === "live";
  const isUpcoming = match.status === "upcoming";
  const isCompleted = match.status === "completed";
  const isDelayed = match.status === "delayed";
  const className =
    "flex h-full min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700";
  const href =
    detailBasePath === null ? null : `${detailBasePath ?? ""}/${encodeURIComponent(match.id)}`;
  const content = (
    <>
      <div className="mb-4 flex items-start justify-between gap-3">
        <p className="text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
          {match.format}
          {match.series && ` (${match.series})`}
        </p>
        <div className="shrink-0 text-xs font-medium">
          {isLive && (
            <span className="flex items-center gap-1.5 text-red-500">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-red-500" />
              </span>
              LIVE
            </span>
          )}

          {isUpcoming && <span className="text-blue-600 dark:text-blue-400">Upcoming</span>}

          {isDelayed && (
            <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
              <IconCloudRain size={15} />
              Delayed
            </span>
          )}

          {isCompleted && (
            <span className="font-normal text-slate-500 dark:text-zinc-400">{match.date}</span>
          )}
        </div>
      </div>

      {/* Teams and Scores */}
      <div className="space-y-4">
        {match.teams.map((team) => {
          const isLoser = isCompleted && Boolean(match.winner) && match.winner !== team.name;

          const isBatting = isLive && match.battingTeam === team.name;

          return (
            <div
              key={team.name}
              className={`flex items-center justify-between gap-3 ${
                isLoser ? "text-slate-500 dark:text-zinc-400" : "text-slate-900 dark:text-zinc-100"
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                {/* Team Flag */}
                <span
                  aria-hidden="true"
                  className="flex w-8 shrink-0 items-center justify-center text-2xl leading-none"
                >
                  {team.flag}
                </span>

                {/* Team Name */}
                <span className="truncate text-sm font-medium sm:text-base">{team.name}</span>

                {/* Currently Batting Indicator */}
                {isBatting && (
                  <span
                    title="Currently batting"
                    aria-label="Currently batting"
                    className="size-1.5 shrink-0 rounded-full bg-emerald-500"
                  />
                )}
              </div>

              {/* Score */}
              <div className="shrink-0 text-right text-sm tabular-nums sm:text-base">
                {isUpcoming || !team.score ? (
                  <span className="text-slate-400 dark:text-zinc-500">—</span>
                ) : (
                  <>
                    <span className="font-semibold">{team.score}</span>

                    {team.overs && (
                      <span className="ml-1 text-xs font-normal text-slate-500 sm:text-sm dark:text-zinc-400">
                        ({team.overs})
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Match Summary */}
      <div className="mt-auto pt-4">
        <div className="border-t border-slate-100 pt-3 dark:border-zinc-800">
          {/* Live Match */}
          {isLive && (
            <p className="text-sm leading-relaxed font-medium text-red-500">
              {match.liveMessage || "Match in progress"}
            </p>
          )}

          {/* Upcoming Match */}
          {isUpcoming && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-zinc-200">
                <IconClock size={16} stroke={1.8} className="shrink-0" />

                <span>
                  {new Date(match.startTime).toLocaleString("en-IN", {
                    day: "numeric",
                    month: "short",
                    hour: "numeric",
                    minute: "2-digit",
                    hour12: true,
                    timeZone: "Asia/Kolkata",
                  })}{" "}
                  IST
                </span>
              </div>

              {match.venue && (
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-zinc-400">
                  <IconMapPin size={15} stroke={1.8} className="shrink-0" />
                  <span className="truncate">{match.venue}</span>
                </div>
              )}
            </div>
          )}

          {/* Completed Match */}
          {isCompleted && (
            <p className="text-sm leading-relaxed font-medium text-slate-700 dark:text-zinc-200">
              {match.result || "Match completed"}
            </p>
          )}

          {/* Delayed Match */}
          {isDelayed && (
            <p className="text-sm leading-relaxed font-medium text-amber-600 dark:text-amber-400">
              {match.result || "Match temporarily delayed"}
            </p>
          )}
        </div>
      </div>
    </>
  );

  return href ? (
    <Link href={href} className={className}>
      {content}
    </Link>
  ) : (
    <article className={className}>{content}</article>
  );
}
