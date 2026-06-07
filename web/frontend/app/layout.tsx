import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kumon Subtraction Practice",
  description: "Column subtraction practice with borrowing visuals and progress tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
