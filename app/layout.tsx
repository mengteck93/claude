import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";

export const metadata: Metadata = {
  title: "Email Broadcast Tool",
  description: "Internal email campaign management system",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="corporate">
      <body>
        <Toaster position="top-right" />
        {children}
      </body>
    </html>
  );
}
