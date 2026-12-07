import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";
import { computeQuote, DEFAULT_PRICING_SETTINGS } from "../src/lib/pricing";
import {
  blogPosts,
  faqs,
  legalPages,
  packages,
  products,
  serviceAreas,
  services,
  showcaseProjects,
  styles,
  suppliers,
} from "./seed-data";

const prisma = new PrismaClient();

async function main() {
  const pricing = await prisma.pricingSettings.upsert({
    where: { version: DEFAULT_PRICING_SETTINGS.version },
    update: {
      rates: DEFAULT_PRICING_SETTINGS.rates,
      designFeePerRoom: DEFAULT_PRICING_SETTINGS.designFeePerRoom,
      designFeePerSqft: DEFAULT_PRICING_SETTINGS.designFeePerSqft,
      pmTiers: DEFAULT_PRICING_SETTINGS.pmTiers,
      pmMode: DEFAULT_PRICING_SETTINGS.pmMode,
      addOns: DEFAULT_PRICING_SETTINGS.addOns,
      guaranteePerDay: DEFAULT_PRICING_SETTINGS.guaranteePerDay,
      active: true,
      note: "Launch rate card. Default uses marginal project-management bands.",
    },
    create: {
      version: DEFAULT_PRICING_SETTINGS.version,
      rates: DEFAULT_PRICING_SETTINGS.rates,
      designFeePerRoom: DEFAULT_PRICING_SETTINGS.designFeePerRoom,
      designFeePerSqft: DEFAULT_PRICING_SETTINGS.designFeePerSqft,
      pmTiers: DEFAULT_PRICING_SETTINGS.pmTiers,
      pmMode: DEFAULT_PRICING_SETTINGS.pmMode,
      addOns: DEFAULT_PRICING_SETTINGS.addOns,
      guaranteePerDay: DEFAULT_PRICING_SETTINGS.guaranteePerDay,
      active: true,
      note: "Launch rate card. Default uses marginal project-management bands.",
    },
  });

  const settings: Record<string, unknown> = {
    contact: {
      phone: "+92 300 1234567",
      whatsapp: "923001234567",
      email: "hello@decorhaus.pk",
      address: "Shop 12, Main Bahadurabad Road, Karachi",
      mapUrl: "https://maps.google.com/?q=Bahadurabad+Karachi",
      hours: "Mon to Sat, 11am to 8pm. Sunday by appointment.",
      ownerConfirmed: false,
    },
    paymentTerms: {
      milestoneSplit: [40, 40, 20],
      instalments: 3,
      instalmentMinTotal: 100000,
      instalmentMarkup: 0,
    },
    guarantee: {
      perDay: 2000,
      warrantyMonths: { ESSENTIAL: 6, SIGNATURE: 6, PREMIUM: 12 },
    },
    travelFee: 2000,
    social: { instagram: "https://instagram.com/decorhaus.pk", facebook: "https://facebook.com/decorhaus.pk" },
    flags: { aiRender: false, onlinePayments: true },
    notifications: {
      bookingConfirmation: "Assalam-o-Alaikum {name}, your DécorHaus site visit is confirmed for {date} at {slot}. Reference {ref}.",
      quoteSent: "Assalam-o-Alaikum {name}, your DécorHaus quote {number} is ready in your portal.",
      paymentReceived: "Thank you {name}. We have verified your payment of {amount}. Receipt {number}.",
    },
  };

  for (const [key, value] of Object.entries(settings)) {
    await prisma.appSetting.upsert({ where: { key }, update: { value: value as object }, create: { key, value: value as object } });
  }

  for (const service of services) {
    await prisma.service.upsert({ where: { slug: service.slug }, update: service, create: service });
  }

  for (const pkg of packages) {
    await prisma.package.upsert({ where: { slug: pkg.slug }, update: pkg, create: pkg });
  }

  for (const style of styles) {
    await prisma.style.upsert({ where: { slug: style.slug }, update: style, create: style });
  }

  for (const area of serviceAreas) {
    await prisma.serviceArea.upsert({ where: { slug: area.slug }, update: area, create: area });
  }

  for (const faq of faqs) {
    const existing = await prisma.faq.findFirst({ where: { questionEn: faq.questionEn } });
    if (existing) await prisma.faq.update({ where: { id: existing.id }, data: faq });
    else await prisma.faq.create({ data: faq });
  }

  const supplierIds = new Map<string, string>();
  for (const supplier of suppliers) {
    const existing = await prisma.supplier.findFirst({ where: { name: supplier.name } });
    const row = existing
      ? await prisma.supplier.update({ where: { id: existing.id }, data: supplier })
      : await prisma.supplier.create({ data: supplier });
    supplierIds.set(supplier.name, row.id);
  }

  for (const product of products) {
    const { supplier, ...data } = product;
    await prisma.product.upsert({
      where: { sku: product.sku },
      update: { ...data, supplierId: supplierIds.get(supplier) ?? null },
      create: { ...data, supplierId: supplierIds.get(supplier) ?? null },
    });
  }

  for (const project of showcaseProjects) {
    await prisma.showcaseProject.upsert({ where: { slug: project.slug }, update: project, create: project });
  }

  for (const post of blogPosts) {
    const { categorySlug, ...data } = post;
    await prisma.blogPost.upsert({
      where: { slug: post.slug },
      update: { ...data, category: categorySlug },
      create: { ...data, category: categorySlug },
    });
  }

  for (const page of legalPages) {
    await prisma.contentPage.upsert({ where: { slug: page.slug }, update: page, create: page });
  }

  const owner = await prisma.user.upsert({
    where: { email: "owner@decorhaus.pk" },
    update: { name: "DécorHaus Owner", role: "OWNER", passwordHash: hashPassword("DecorHaus#2026") },
    create: { email: "owner@decorhaus.pk", name: "DécorHaus Owner", role: "OWNER", passwordHash: hashPassword("DecorHaus#2026") },
  });

  await prisma.user.upsert({
    where: { email: "designer@decorhaus.pk" },
    update: { name: "Hina Designer", role: "DESIGNER", passwordHash: hashPassword("DecorHaus#2026") },
    create: { email: "designer@decorhaus.pk", name: "Hina Designer", role: "DESIGNER", passwordHash: hashPassword("DecorHaus#2026") },
  });

  await prisma.user.upsert({
    where: { email: "pm@decorhaus.pk" },
    update: { name: "Usman Project Manager", role: "PROJECT_MANAGER", passwordHash: hashPassword("DecorHaus#2026") },
    create: { email: "pm@decorhaus.pk", name: "Usman Project Manager", role: "PROJECT_MANAGER", passwordHash: hashPassword("DecorHaus#2026") },
  });

  const customer = await prisma.user.upsert({
    where: { phone: "03001234567" },
    update: { name: "Ayesha Khan", email: "ayesha@example.com" },
    create: { phone: "03001234567", name: "Ayesha Khan", email: "ayesha@example.com", role: "CUSTOMER" },
  });

  for (const weekday of [1, 2, 3, 4, 5, 6]) {
    await prisma.staffAvailability.upsert({
      where: { staffId_weekday: { staffId: owner.id, weekday } },
      update: { startMinute: 660, endMinute: 1200, slotMinutes: 60, active: true },
      create: { staffId: owner.id, weekday, startMinute: 660, endMinute: 1200, slotMinutes: 60 },
    });
  }

  const quoteBreakdown = computeQuote(
    { areaSqft: 150, rooms: 1, packageId: "SIGNATURE", addOnIds: ["false-ceiling"] },
    DEFAULT_PRICING_SETTINGS,
  );

  const lead1 = await prisma.lead.upsert({
    where: { ref: "DH-2026-0001" },
    update: { status: "WON", userId: customer.id },
    create: {
      ref: "DH-2026-0001",
      name: "Ayesha Khan",
      phone: "03001234567",
      email: "ayesha@example.com",
      area: "Clifton",
      propertyType: "Flat",
      service: "3D design and layout",
      packageSlug: "signature",
      budgetBand: "Rs 2–3 lakh",
      visitType: "HOME",
      source: "WEBSITE",
      status: "WON",
      notes: "Sea-facing bedroom and lounge. Wants washable fabrics.",
      userId: customer.id,
      ownerId: owner.id,
      estimate: quoteBreakdown,
    },
  });

  const lead2 = await prisma.lead.upsert({
    where: { ref: "DH-2026-0002" },
    update: {},
    create: {
      ref: "DH-2026-0002",
      name: "Bilal Ahmed",
      phone: "03219876543",
      area: "Gulshan-e-Iqbal",
      propertyType: "Flat",
      service: "Design consultation",
      packageSlug: "essential",
      budgetBand: "Rs 1–2 lakh",
      visitType: "HOME",
      source: "WHATSAPP",
      status: "VISIT_BOOKED",
      notes: "Damp on the north wall. Wants a storage-first layout.",
      ownerId: owner.id,
    },
  });

  await prisma.lead.upsert({
    where: { ref: "DH-2026-0003" },
    update: {},
    create: {
      ref: "DH-2026-0003",
      name: "Sana Iqbal",
      phone: "03331234567",
      area: "DHA",
      propertyType: "House",
      service: "Execution with one project manager",
      packageSlug: "premium",
      budgetBand: "Rs 5–8 lakh",
      visitType: "VIDEO",
      source: "REFERRAL",
      status: "CONTACTED",
      ownerId: owner.id,
    },
  });

  const lead4 = await prisma.lead.upsert({
    where: { ref: "DH-2026-0004" },
    update: {},
    create: {
      ref: "DH-2026-0004",
      name: "Hamza Café",
      phone: "03451234567",
      area: "PECHS",
      propertyType: "Café",
      service: "3D design and layout",
      packageSlug: "signature",
      budgetBand: "Rs 5–8 lakh",
      visitType: "STUDIO",
      source: "INSTAGRAM",
      status: "QUOTE_SENT",
      ownerId: owner.id,
    },
  });

  const tomorrow = new Date();
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  tomorrow.setUTCHours(0, 0, 0, 0);

  await prisma.booking.upsert({
    where: { ref: "DH-B-2026-0001" },
    update: {},
    create: {
      ref: "DH-B-2026-0001",
      leadId: lead2.id,
      area: "Gulshan-e-Iqbal",
      date: tomorrow,
      slot: "11:00",
      visitType: "HOME",
      status: "CONFIRMED",
      staffId: owner.id,
    },
  });

  const acceptedQuote = await prisma.quote.upsert({
    where: { number: "Q-2026-0001" },
    update: {},
    create: {
      number: "Q-2026-0001",
      leadId: lead1.id,
      userId: customer.id,
      status: "ACCEPTED",
      settingsVersion: DEFAULT_PRICING_SETTINGS.version,
      executionCost: quoteBreakdown.executionCost,
      designFee: quoteBreakdown.designFee,
      pmFee: quoteBreakdown.pmFee,
      addOns: quoteBreakdown.addOns,
      total: quoteBreakdown.total,
      lines: [
        { kind: "execution", description: "Signature execution, 150 sq ft", qty: 150, unit: "sq ft", unitPrice: 900 },
        { kind: "addon", description: "False ceiling with cove lighting", qty: 1, unit: "job", unitPrice: 45000 },
      ],
      breakdown: quoteBreakdown,
      validUntil: new Date("2027-01-15T00:00:00Z"),
      handoverDate: new Date("2026-12-20T00:00:00Z"),
      acceptedAt: new Date("2026-11-18T10:00:00Z"),
      acceptedName: "Ayesha Khan",
    },
  });

  await prisma.quote.upsert({
    where: { number: "Q-2026-0002" },
    update: {},
    create: {
      number: "Q-2026-0002",
      leadId: lead4.id,
      status: "SENT",
      settingsVersion: DEFAULT_PRICING_SETTINGS.version,
      executionCost: 540000,
      designFee: 30000,
      pmFee: 58800,
      addOns: 0,
      total: 628800,
      lines: [
        { kind: "execution", description: "Café fit-out, 600 sq ft", qty: 600, unit: "sq ft", unitPrice: 900 },
      ],
      breakdown: computeQuote({ areaSqft: 600, rooms: 3, packageId: "SIGNATURE", addOnIds: [] }),
      validUntil: new Date("2027-01-15T00:00:00Z"),
      handoverDate: new Date("2027-01-30T00:00:00Z"),
    },
  });

  const project = await prisma.project.upsert({
    where: { code: "PRJ-2026-0001" },
    update: {},
    create: {
      code: "PRJ-2026-0001",
      quoteId: acceptedQuote.id,
      userId: customer.id,
      managerId: owner.id,
      name: "Clifton sea-air bedroom and lounge",
      area: "Clifton",
      status: "IN_PROGRESS",
      startDate: new Date("2026-11-20T00:00:00Z"),
      guaranteedDate: new Date("2026-12-20T00:00:00Z"),
      pmFeeBase: quoteBreakdown.pmFee,
    },
  });

  const milestones = [
    { title: "Site protection and demolition", dueDate: "2026-11-22", sort: 1, completedAt: "2026-11-22" },
    { title: "Electrical and lighting first fix", dueDate: "2026-11-27", sort: 2, completedAt: "2026-11-27" },
    { title: "False ceiling and cove light", dueDate: "2026-12-03", sort: 3, completedAt: "2026-12-03" },
    { title: "Paint and feature wall", dueDate: "2026-12-10", sort: 4, completedAt: null },
    { title: "Furniture, curtains and styling", dueDate: "2026-12-17", sort: 5, completedAt: null },
    { title: "Snag list and handover", dueDate: "2026-12-20", sort: 6, completedAt: null },
  ];

  for (const milestone of milestones) {
    const existing = await prisma.milestone.findFirst({ where: { projectId: project.id, title: milestone.title } });
    const data = {
      title: milestone.title,
      dueDate: new Date(`${milestone.dueDate}T00:00:00Z`),
      completedAt: milestone.completedAt ? new Date(`${milestone.completedAt}T00:00:00Z`) : null,
      sort: milestone.sort,
    };
    if (existing) await prisma.milestone.update({ where: { id: existing.id }, data });
    else await prisma.milestone.create({ data: { ...data, projectId: project.id } });
  }

  const updates = [
    { body: "Site protected. Old tube lights removed and wiring checked. Two circuits moved to the UPS line.", photoUrl: "/illustrations/progress-wiring.svg" },
    { body: "False ceiling frame complete. Cove light channel tested at 2700 K.", photoUrl: "/illustrations/progress-ceiling.svg" },
  ];
  for (const update of updates) {
    const existing = await prisma.progressUpdate.findFirst({ where: { projectId: project.id, body: update.body } });
    if (!existing) {
      await prisma.progressUpdate.create({ data: { ...update, projectId: project.id, authorId: owner.id } });
    }
  }

  const woodworks = supplierIds.get("Karachi Woodworks");
  const lighting = supplierIds.get("Cobalt Lighting Co.");
  if (woodworks && lighting) {
    const purchases = [
      { supplierId: woodworks, description: "Custom wardrobe carcass and shutters", qty: 1, unitPrice: 96000, commissionRate: 0.08 },
      { supplierId: lighting, description: "Cove LED strip and warm spots", qty: 1, unitPrice: 42000, commissionRate: 0.09 },
    ];
    for (const purchase of purchases) {
      const existing = await prisma.purchase.findFirst({ where: { projectId: project.id, description: purchase.description } });
      if (!existing) {
        await prisma.purchase.create({
          data: {
            ...purchase,
            projectId: project.id,
            commissionAmount: Math.round(purchase.unitPrice * purchase.qty * purchase.commissionRate),
            status: "INVOICED",
          },
        });
      }
    }
  }

  const payments = [
    { number: "PAY-2026-0001", amount: Math.round(quoteBreakdown.total * 0.4), status: "VERIFIED" as const, method: "BANK_TRANSFER", reference: "MCB-889123", paidAt: new Date("2026-11-19T10:00:00Z") },
    { number: "PAY-2026-0002", amount: Math.round(quoteBreakdown.total * 0.4), status: "PENDING" as const, method: "BANK_TRANSFER", reference: null, paidAt: null },
  ];
  for (const payment of payments) {
    await prisma.payment.upsert({
      where: { number: payment.number },
      update: {},
      create: {
        ...payment,
        projectId: project.id,
        quoteId: acceptedQuote.id,
        userId: customer.id,
        verifiedById: payment.status === "VERIFIED" ? owner.id : null,
      },
    });
  }

  await prisma.auditLog.create({
    data: { actorId: owner.id, actorName: "DécorHaus Owner", action: "SEED", entity: "System", meta: { pricingVersion: pricing.version } },
  });

  console.log("Seed complete.");
  console.log(`  Services: ${services.length}, packages: ${packages.length}, styles: ${styles.length}`);
  console.log(`  Areas: ${serviceAreas.length}, FAQs: ${faqs.length}, projects: ${showcaseProjects.length}, posts: ${blogPosts.length}`);
  console.log(`  Products: ${products.length}, suppliers: ${suppliers.length}`);
  console.log("  Staff login: owner@decorhaus.pk / DecorHaus#2026");
  console.log("  Demo customer: 03001234567");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
