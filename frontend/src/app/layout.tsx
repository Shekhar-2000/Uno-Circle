import "./globals.css";
import type { Metadata } from "next";
import { GoogleOAuthProvider } from "@react-oauth/google";
import AiAvatarWidget from "@/components/AiAvatarWidget";

export const metadata: Metadata = {
  title: "Uno Circle — Elite Interior Design",
  description:
    "Uno Circle is a premium real estate and interior design agency. Submit your enquiry and receive our exclusive 2026 Interior Designs guide.",
  keywords: "Uno Circle, real estate, interior design, luxury, commercial, residential",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500;600&family=Inter:wght@400;500;600&family=EB+Garamond:wght@400;500&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body suppressHydrationWarning>
        <GoogleOAuthProvider clientId="151038496530-8bq6ujbpbd9lvvo1spo6toech8f6r5m0.apps.googleusercontent.com">
          {children}
          <AiAvatarWidget />
        </GoogleOAuthProvider>
      </body>
    </html>
  );
}
