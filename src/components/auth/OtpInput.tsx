"use client";

import { useRef } from "react";

export function OtpInput({
  value,
  onChange,
  onComplete,
  disabled,
  length = 6,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  disabled?: boolean;
  /** number of digits Supabase is configured to send (default 6) */
  length?: number;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const digits = value.replace(/ /g, "");

  const setDigit = (i: number, digit: string) => {
    const chars = value.padEnd(length, " ").split(" ");
    chars[i] = digit || " ";
    const next = chars.join("").trimEnd();
    onChange(next);
    if (digit && i < length - 1) refs.current[i + 1]?.focus();
    if (next.replace(/ /g, "").length === length)
      onComplete?.(next.replace(/ /g, ""));
  };

  return (
    <div
      className="flex justify-center gap-2"
      role="group"
      aria-label={`Kod OTP ${length} digit`}
    >
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          disabled={disabled}
          aria-label={`Digit ${i + 1}`}
          value={value[i] ?? ""}
          className={`h-14 w-12 rounded-input border-2 text-center text-2xl font-extrabold focus:outline-none ${
            digits.length === length
              ? "border-success bg-success-light"
              : "border-line bg-white"
          } disabled:opacity-60`}
          onChange={(e) =>
            setDigit(i, e.target.value.replace(/\D/g, "").slice(-1))
          }
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !value[i] && i > 0) {
              refs.current[i - 1]?.focus();
            }
          }}
          onPaste={(e) => {
            e.preventDefault();
            const pasted = e.clipboardData
              .getData("text")
              .replace(/\D/g, "")
              .slice(0, length);
            if (pasted) {
              onChange(pasted);
              if (pasted.length === length)
                onComplete?.(pasted);
              else refs.current[Math.min(pasted.length, length - 1)]?.focus();
            }
          }}
        />
      ))}
    </div>
  );
}
