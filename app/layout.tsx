import "./globals.css";
export const metadata = {
  title: "Fieldwork Coffee Roasters",
  description:
    "Explore eight single-origin coffees with a personal brew guide. Independent pickup demo.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/mark.png", apple: "/mark.png" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
