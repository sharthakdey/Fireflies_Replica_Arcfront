import "./globals.css";

export const metadata = { title: "Meetly — Meeting intelligence", description: "A focused workspace for meeting notes and transcripts." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

