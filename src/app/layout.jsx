import { Baloo_2, Rubik } from "next/font/google";
import { ClickFeedbackProvider } from "@/components/ClickFeedbackProvider";
import { HeyDJProvider } from "@/lib/heydj-store";
import "./globals.css";

const baloo = Baloo_2({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-display",
  display: "swap",
});

const rubik = Rubik({
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata = {
  title: "HeyDJ!",
  description: "Live song requests for the dance floor.",
};

export const viewport = {
  themeColor: "#05020A",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" dir="ltr" className={`${baloo.variable} ${rubik.variable}`}>
      <body className="bg-background font-sans text-primary antialiased">
        <HeyDJProvider>
          <ClickFeedbackProvider>{children}</ClickFeedbackProvider>
        </HeyDJProvider>
      </body>
    </html>
  );
}
