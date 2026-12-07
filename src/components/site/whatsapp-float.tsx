import { MessageCircle } from "lucide-react";
import { getSiteSettings, whatsappLink } from "@/lib/settings";

export async function WhatsAppFloat({ label }: { label: string }) {
  const settings = await getSiteSettings();
  const href = whatsappLink(
    settings.contact.whatsapp,
    "Assalam-o-Alaikum DécorHaus, I would like to ask about interior design for my space in Karachi.",
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="fixed bottom-5 end-4 z-40 inline-flex size-[54px] items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline-white"
    >
      <MessageCircle className="size-6" aria-hidden="true" />
    </a>
  );
}
