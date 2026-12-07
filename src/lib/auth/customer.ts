import { prisma } from "@/lib/db";
import { normalizePakistaniPhone, phoneVariants } from "@/lib/auth/phone";

/**
 * Customers may exist with legacy phone formats (0300..., +92300..., 0092...).
 * Reuse the richest matching record and fold duplicates into it.
 */
export async function findOrCreateCustomer(phone: string) {
  const normalized = normalizePakistaniPhone(phone);
  if (!normalized) return null;
  const variants = phoneVariants(normalized);
  const matches = await prisma.user.findMany({
    where: { phone: { in: variants } },
    include: { _count: { select: { leads: true, projects: true, designs: true } } },
  });

  if (matches.length === 0) {
    return prisma.user.create({
      data: { phone: normalized, name: "DécorHaus client", role: "CUSTOMER" },
    });
  }

  const ranked = [...matches].sort((a, b) => {
    const score = (user: (typeof matches)[number]) =>
      user._count.leads * 10 + user._count.projects * 10 + user._count.designs + (user.passwordHash ? 1 : 0);
    return score(b) - score(a);
  });
  const primary = ranked[0];
  const duplicates = ranked.slice(1);

  for (const duplicate of duplicates) {
    await prisma.$transaction([
      prisma.lead.updateMany({ where: { userId: duplicate.id }, data: { userId: primary.id } }),
      prisma.booking.updateMany({ where: { userId: duplicate.id }, data: { userId: primary.id } }),
      prisma.design.updateMany({ where: { userId: duplicate.id }, data: { userId: primary.id } }),
      prisma.quote.updateMany({ where: { userId: duplicate.id }, data: { userId: primary.id } }),
      prisma.project.updateMany({ where: { userId: duplicate.id }, data: { userId: primary.id } }),
      prisma.payment.updateMany({ where: { userId: duplicate.id }, data: { userId: primary.id } }),
      prisma.review.updateMany({ where: { userId: duplicate.id }, data: { userId: primary.id } }),
      prisma.user.delete({ where: { id: duplicate.id } }),
    ]);
  }

  const finalPrimary = primary.phone === normalized
    ? primary
    : await prisma.user.update({ where: { id: primary.id }, data: { phone: normalized } });
  return finalPrimary;
}
