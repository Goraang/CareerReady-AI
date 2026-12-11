import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareerReady AI — Land Your Dream Job",
  description: "AI-powered career platform that analyzes your resume, matches you with jobs, tailors your application, and prepares you for interviews with voice-based AI coaching.",
  keywords: "AI resume, ATS score, job matching, interview prep, career coaching, resume builder",
  openGraph: {
    title: "CareerReady AI",
    description: "Land your dream job with AI-powered career coaching",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <script dangerouslySetInnerHTML={{ __html: "try { if (localStorage.getItem('careerready-theme') === 'light') document.documentElement.classList.add('light'); } catch {}" }} />
      </head>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
