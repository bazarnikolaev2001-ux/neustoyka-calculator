"use client";

import { useEffect, useState } from "react";

type Props = {
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  className?: string;
  placeholder?: string;
  /** Если true, пустое поле даёт undefined вместо 0 */
  allowEmpty?: boolean;
};

function formatDisplay(value: number | undefined): string {
  if (value === undefined || Number.isNaN(value)) return "";
  return String(value).replace(".", ",");
}

function parseInput(text: string): number | null {
  const cleaned = text.trim().replace(/\s/g, "").replace(",", ".");
  if (cleaned === "" || cleaned === ".") return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function DecimalInput({
  value,
  onChange,
  className = "input-field",
  placeholder,
  allowEmpty = false,
}: Props) {
  const [text, setText] = useState(() => formatDisplay(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(formatDisplay(value));
    }
  }, [value, focused]);

  return (
    <input
      type="text"
      inputMode="decimal"
      className={className}
      placeholder={placeholder}
      value={text}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        setText(formatDisplay(value));
      }}
      onChange={(e) => {
        const next = e.target.value;
        if (next !== "" && !/^\d*[.,]?\d*$/.test(next)) return;
        setText(next);
        if (next === "" || next === "," || next === ".") {
          onChange(allowEmpty ? undefined : 0);
          return;
        }
        const parsed = parseInput(next);
        if (parsed !== null) onChange(parsed);
      }}
    />
  );
}
