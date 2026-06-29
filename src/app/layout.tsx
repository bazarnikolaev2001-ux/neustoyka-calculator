import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  title: "Капает — калькулятор неустойки",
  description:
    "Расчёт неустойки по ст. 395 ГК РФ или по договору. Экспорт в Excel для суда и претензии.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className={`${inter.variable} font-sans`}>
        {children}
      </body>
    </html>
  );
}
