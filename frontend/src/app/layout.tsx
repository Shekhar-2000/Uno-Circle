import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Uno Suite — Elite Interior Design",
  description:
    "Uno Suite is a premium real estate and interior design agency. Submit your enquiry and receive our exclusive 2026 Interior Designs guide.",
  keywords: "Uno Suite, real estate, interior design, luxury, commercial, residential",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
