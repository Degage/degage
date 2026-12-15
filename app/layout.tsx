import { Bricolage_Grotesque, Nunito_Sans } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import '@/app/globals.css';

import { PreviewEnvironmentBanner } from '@/app/components/preview-environment-banner';

const displayFont = Bricolage_Grotesque({
  subsets: ['latin', 'latin-ext'],
  weight: ['600', '700'],
  variable: '--font-bricolage',
  display: 'swap',
});

const bodyFont = Nunito_Sans({
  subsets: ['latin', 'latin-ext'],
  weight: ['400', '600', '700'],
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
