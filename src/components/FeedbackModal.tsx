"use client";

import { Lightbulb, Loader2, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

type Props = {
  open: boolean;
  onClose: () => void;
};

export function FeedbackModal({ open, onClose }: Props) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSent(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      dialogRef.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus();
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          contact,
          website: honeypot,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Не удалось отправить");
      }
      setSent(true);
      setMessage("");
      setContact("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Не удалось отправить сообщение"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-[2px] sm:items-center"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="section-card w-full max-w-md !p-0 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-xl bg-brand-100 p-2 text-brand-600">
              <Lightbulb className="h-5 w-5" />
            </div>
            <div>
              <p className="section-label">Обратная связь</p>
              <h2
                id={titleId}
                className="mt-0.5 text-lg font-semibold text-slate-900"
              >
                Предложение по сайту
              </h2>
            </div>
          </div>
          <button
            type="button"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            onClick={onClose}
            aria-label="Закрыть"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 py-4">
          {sent ? (
            <div className="space-y-4 py-2">
              <p className="text-sm leading-relaxed text-slate-600">
                Спасибо! Сообщение отправлено — мы его прочитаем.
              </p>
              <button type="button" className="btn-primary w-full" onClick={onClose}>
                Закрыть
              </button>
            </div>
          ) : (
            <form className="relative space-y-4" onSubmit={handleSubmit}>
              <p className="text-sm leading-relaxed text-slate-500">
                Напишите, чего не хватает в калькуляторе или что можно улучшить.
              </p>

              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">
                  Ваше предложение
                </span>
                <textarea
                  className="input-field min-h-[120px] resize-y"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Например: добавить расчёт госпошлины…"
                  required
                  maxLength={2000}
                  disabled={loading}
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">
                  Контакт{" "}
                  <span className="font-normal text-slate-400">(необязательно)</span>
                </span>
                <input
                  type="text"
                  className="input-field"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="Email или Telegram"
                  maxLength={200}
                  disabled={loading}
                  autoComplete="email"
                />
              </label>

              {/* honeypot */}
              <div className="absolute -left-[9999px] opacity-0" aria-hidden="true">
                <label>
                  Не заполняйте
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                  />
                </label>
              </div>

              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={onClose}
                  disabled={loading}
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={loading || message.trim().length < 10}
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Отправка…
                    </>
                  ) : (
                    "Отправить"
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
