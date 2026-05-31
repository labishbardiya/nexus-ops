import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NexusOps - AI SRE Investigator",
  description: "Diagnose production incidents in seconds with cross-source SQL intelligence",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased">
        {children}
      </body>
    </html>
  );
}
