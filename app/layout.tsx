import localFont from 'next/font/local';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import '@/app/globals.css';

import { PreviewEnvironmentBanner } from '@/app/components/preview-environment-banner';

const displayFont = localFont({
  src: './fonts/bricolage-grotesque.woff2',
  weight: '600 700',
  variable: '--font-bricolage',
  display: 'swap',
});

const bodyFont = localFont({
  src: './fonts/nunito-sans.woff2',
  weight: '400 700',
  variable: '--font-nunito',
  display: 'swap',
});

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} className={`${displayFont.variable} ${bodyFont.variable}`} suppressHydrationWarning>
      <body>
        <NextIntlClientProvider messages={messages}>
          <PreviewEnvironmentBanner />
          <div className="preview-banner-offset">{children}</div>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
