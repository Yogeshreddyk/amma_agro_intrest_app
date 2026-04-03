import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Amma Agro Agencies Outstanding Desk",
  description: "Track customer outstandings and email PDF statements from one dashboard.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
