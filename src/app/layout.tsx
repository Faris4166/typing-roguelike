import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Typebound - Typing Roguelike",
  description: "A fast-paced typing roguelike. Defeat creatures by typing Lorem Ipsum.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
