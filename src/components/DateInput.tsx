"use client";

import { useEffect, useState } from "react";
import { formatDateRu, parseRuDate } from "@/lib/format";

type Props = {
  value: string;
  onChange: (isoDate: string) => void;
  className?: string;
  placeholder?: string;
};

export function DateInput({
  value,
  onChange,
  className = "input-field",
  placeholder = "дд.мм.гггг",
}: Props) {
  const [text, setText] = useState(() => formatDateRu(value));

  useEffect(() => {
    setText(formatDateRu(value));
  }, [value]);

  const commit = () => {
    const trimmed = text.trim();
    if (!trimmed) {
      setText(formatDateRu(value));
      return;
    }
    const iso = parseRuDate(trimmed);
    if (iso) {
      onChange(iso);
      setText(formatDateRu(iso));
    } else {
      setText(formatDateRu(value));
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      className={className}
      placeholder={placeholder}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commit();
        }
      }}
    />
  );
}
