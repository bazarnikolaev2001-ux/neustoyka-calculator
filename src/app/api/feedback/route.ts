import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";

const FEEDBACK_TO = process.env.FEEDBACK_TO ?? "kapaetrf@yandex.ru";
const MAX_MESSAGE = 2000;
const MAX_CONTACT = 200;
const MIN_MESSAGE = 10;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_MAX = 5;

const rateLimit = new Map<string, number[]>();

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (rateLimit.get(ip) ?? []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS
  );
  rateLimit.set(ip, recent);
  if (recent.length >= RATE_LIMIT_MAX) return true;
  recent.push(now);
  rateLimit.set(ip, recent);
  return false;
}

type Body = {
  message?: unknown;
  contact?: unknown;
  website?: unknown; // honeypot
};

export async function POST(request: NextRequest) {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    return NextResponse.json(
      {
        error:
          "Отправка временно недоступна. Попробуйте позже или напишите на kapaetrf@yandex.ru",
      },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { error: "Слишком много сообщений. Попробуйте через час." },
      { status: 429 }
    );
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  }

  // honeypot — боты заполняют скрытое поле
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true });
  }

  const message =
    typeof body.message === "string" ? body.message.trim() : "";
  const contact =
    typeof body.contact === "string" ? body.contact.trim() : "";

  if (message.length < MIN_MESSAGE) {
    return NextResponse.json(
      { error: `Напишите предложение подробнее (минимум ${MIN_MESSAGE} символов).` },
      { status: 400 }
    );
  }
  if (message.length > MAX_MESSAGE) {
    return NextResponse.json(
      { error: `Сообщение слишком длинное (максимум ${MAX_MESSAGE} символов).` },
      { status: 400 }
    );
  }
  if (contact.length > MAX_CONTACT) {
    return NextResponse.json(
      { error: "Контакт слишком длинный." },
      { status: 400 }
    );
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "smtp.yandex.ru",
    port: Number(process.env.SMTP_PORT ?? 465),
    secure: true,
    auth: { user, pass },
  });

  const subject = "Капает.рф — предложение по сайту";
  const text = [
    "Новое предложение с сайта Капает.рф",
    "",
    contact ? `Контакт: ${contact}` : "Контакт: не указан",
    `IP: ${ip}`,
    `Дата: ${new Date().toISOString()}`,
    "",
    "Сообщение:",
    message,
  ].join("\n");

  try {
    await transporter.sendMail({
      from: `"Капает.рф" <${user}>`,
      to: FEEDBACK_TO,
      replyTo: contact.includes("@") ? contact : undefined,
      subject,
      text,
    });
  } catch (err) {
    console.error("feedback mail error", err);
    return NextResponse.json(
      { error: "Не удалось отправить сообщение. Попробуйте позже." },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true });
}
