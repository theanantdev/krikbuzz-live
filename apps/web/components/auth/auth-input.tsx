"use client";

import { useState } from "react";
import { IconEye, IconEyeOff, type Icon } from "@tabler/icons-react";

interface AuthInputProps {
  name: string;
  label: string;
  type?: "text" | "email" | "password";
  placeholder: string;
  icon: Icon;
  error?: string;
  autoComplete?: string;
  disabled?: boolean;
}

export default function AuthInput({
  name,
  label,
  type = "text",
  placeholder,
  icon: InputIcon,
  error,
  autoComplete,
  disabled,
}: AuthInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="space-y-2">
      <label
        htmlFor={name}
        className="block text-sm font-medium text-slate-700 dark:text-slate-300"
      >
        {label}
      </label>

      <div className="relative">
        <InputIcon
          size={20}
          stroke={1.8}
          className="absolute top-1/2 left-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
        />

        <input
          id={name}
          name={name}
          type={type === "password" && visible ? "text" : type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : undefined}
          className={`w-full rounded-xl border bg-slate-50 py-3.5 pl-12 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 disabled:opacity-60 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 ${
            error
              ? "border-red-500 focus:ring-4 focus:ring-red-500/10 dark:border-red-400"
              : "border-slate-200 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-slate-700 dark:focus:border-emerald-400"
          }`}
        />

        {type === "password" && (
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => setVisible(!visible)}
            className="absolute top-1/2 right-4 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
          >
            {visible ? <IconEyeOff size={20} /> : <IconEye size={20} />}
          </button>
        )}
      </div>

      {error && (
        <p id={`${name}-error`} className="text-xs text-red-500 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
