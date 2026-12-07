import { LegalPage } from "@/components/site/legal-page";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <LegalPage slug="guarantee" locale={locale} />;
}
