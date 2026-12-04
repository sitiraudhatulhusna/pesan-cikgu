"use client";

import type { ReactNode } from "react";

type Color = "blue" | "yellow" | "white" | "purple" | "outline" | "ghost";

const styles: Record<Color, { base: string; shadow: string }> = {
  blue: {
    base: "bg-btn text-white hover:bg-primary-dark",
    shadow: "0 6px 0 #1a47b0",
  },
  yellow: {
    base: "bg-parent text-parent-text hover:brightness-105",
    shadow: "0 6px 0 #d9a21a",
  },
  white: {
    base: "bg-white text-ink hover:bg-soft",
    shadow: "0 6px 0 #d6dae3",
  },
  purple: {
    base: "bg-teacher text-white hover:brightness-110",
    shadow: "0 6px 0 #4c1d95",
  },
  outline: {
    base: "bg-transparent text-ink border-2 border-line hover:bg-soft",
    shadow: "none",
  },
  ghost: {
    base: "bg-transparent text-muted hover:bg-soft",
    shadow: "none",
  },
};

export function ChunkyButton({
  color = "blue",
  className = "",
  disabled,
  loading,
  children,
  ...rest
}: {
  color?: Color;
  className?: string;
  disabled?: boolean;
  loading?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const s = styles[color];
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      style={{ boxShadow: disabled || loading ? "none" : s.shadow }}
      className={`btn-chunky inline-flex items-center justify-center gap-2 rounded-pill px-6 py-3 font-extrabold disabled:cursor-not-allowed disabled:bg-[#e5e7eb] disabled:text-[#9ca3af] ${s.base} ${className}`}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
    />
  );
}

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-left">
      <span className="mb-1.5 block text-sm font-extrabold text-ink">
        {label}
      </span>
      {children}
      {error && (
        <span role="alert" className="mt-1 block text-sm font-bold text-red-500">
          {error}
        </span>
      )}
    </label>
  );
}

export const inputClass =
  "w-full rounded-input border-2 border-line bg-white px-4 py-3 font-bold text-ink placeholder:font-semibold placeholder:text-muted/60 focus:border-primary focus:outline-none";
