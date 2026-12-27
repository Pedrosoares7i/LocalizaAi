import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Localiza Aí — Encontre onde comer perto de você",
  description:
    "Descubra restaurantes, lanchonetes, bares, hamburguerias e muito mais perto de você. Avaliações, horários e contato em um só lugar.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className={`${jakarta.variable} antialiased`}>{children}</body>
    </html>
  );
}
