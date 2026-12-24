import "./globals.css";

export const metadata = {
  title: "gauth · Google account switcher for n8n",
  description: "Connect, switch and disconnect the Google account behind your n8n workflows.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#16191f" },
    { media: "(prefers-color-scheme: light)", color: "#f5f6f8" },
  ],
};

const themeScript = `(function(){try{var t=localStorage.getItem('site-theme');if(!t)t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';document.documentElement.setAttribute('data-theme',t)}catch(e){}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
