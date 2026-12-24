// components/admin/MatchActionModal.tsx

"use client";

import { useEffect, useRef, useState } from "react";
import { IconX, IconAlertTriangle } from "@tabler/icons-react";

export type MatchAction = "end" | "abandon";

interface Props {
  action: MatchAction;
  isPending?: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

const reasons: Record<MatchAction, string[]> = {
  end: ["Match completed", "Other"],
  abandon: ["Rain abandonment", "Technical issue", "Match cancelled", "Other"],
};

export default function MatchActionModal({ action, isPending = false, onClose, onConfirm }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState("");
  const [customReason, setCustomReason] = useState("");

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const fieldClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-900";

  return (
    <dialog
      ref={dialogRef}
      onCancel={onClose}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-24px)] max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-white sm:p-6"
    >
      <div className="mb-5 flex items-center justify-between">
        <div className="flex size-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/10">
          <IconAlertTriangle size={25} />
        </div>

        <button
          type="button"
          aria-label="Close dialog"
          onClick={onClose}
          className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-zinc-800"
        >
          <IconX size={20} />
        </button>
      </div>

      <h2 className="text-xl font-semibold capitalize">{action} match</h2>

      <p className="mt-2 text-sm text-slate-500 dark:text-zinc-400">
        Provide a reason to {action} this match.
      </p>

      <form
        className="mt-6 space-y-4"
        onSubmit={(event) => {
          event.preventDefault();

          const finalReason = reason === "Other" ? customReason.trim() : reason;

          if (finalReason) {
            onConfirm(finalReason);
          }
        }}
      >
        <div className="space-y-2">
          <label htmlFor="reason" className="text-sm font-medium">
            Reason
          </label>

          <select
            id="reason"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={fieldClass}
            disabled={isPending}
          >
            <option value="">Select a reason</option>

            {reasons[action].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {reason === "Other" && (
          <textarea
            required
            rows={3}
            value={customReason}
            onChange={(e) => setCustomReason(e.target.value)}
            placeholder="Write your reason..."
            className={fieldClass}
            disabled={isPending}
          />
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isPending}
            className="min-h-12 flex-1 rounded-xl border border-slate-200 text-sm font-medium disabled:opacity-50 dark:border-zinc-700"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isPending}
            className="min-h-12 flex-1 rounded-xl bg-indigo-600 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {isPending ? "Saving..." : `Confirm ${action}`}
          </button>
        </div>
      </form>
    </dialog>
  );
}
