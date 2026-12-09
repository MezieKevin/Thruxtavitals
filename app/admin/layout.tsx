import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin",
  description: "Private admin desk",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
      noarchive: true,
      nosnippet: true,
    },
  },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
