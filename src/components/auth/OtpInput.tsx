"use client";

import { useRef } from "react";

export function OtpInput({
  value,
  onChange,
  onComplete,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  disabled?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const setDigit = (i: number, digit: string) => {
    const chars = value.padEnd(6, " ").split(" ");
    chars[i] = digit || " ";
    const next = chars.join("").trimEnd();
    onChange(next);
    if (digit && i < 5) refs.current[i + 1]?.focus();
    if (next.replace(/ /g, "").length === 6) onComplete?.(next.replace(/ /g, ""));
  };

  return (
    <div className="flex justify-center gap-2" role="group" aria-label="Kod OTP 6 digit">
      {Array.from({ length: 6 }, (_, i) => (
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
            value.replace(/ /g, "").length === 6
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
              .slice(0, 6);
            if (pasted) {
              onChange(pasted);
              if (pasted.length === 6) onComplete?.(pasted);
              else refs.current[Math.min(pasted.length, 5)]?.focus();
            }
          }}
        />
      ))}
    </div>
  );
}
