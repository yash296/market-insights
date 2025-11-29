import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "Market Insights Generator",
    description: "Get real-time stock data, news, and AI-powered market insights",
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <body>{children}</body>
        </html>
    );
}

