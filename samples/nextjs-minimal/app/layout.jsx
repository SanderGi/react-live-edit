import "./globals.css";

export const metadata = {
  title: "React Live Edit Next.js Sample",
  description: "Professional demo for live browser-to-source editing",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
