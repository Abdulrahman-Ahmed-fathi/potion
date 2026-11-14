import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();


async function main() {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "ADMIN_EMAIL and ADMIN_PASSWORD must be set."
    );
  }

  const hashedPassword = await bcrypt.hash(adminPassword, 12);

  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: { password: hashedPassword },
    create: {
      email: adminEmail,
      password: hashedPassword,
    },
  });

  const categories = await Promise.all([
    prisma.category.upsert({
      where: { slug: "pour-homme" },
      update: {},
      create: { name: "Pour Homme", slug: "pour-homme" },
    }),
    prisma.category.upsert({
      where: { slug: "pour-femme" },
      update: {},
      create: { name: "Pour Femme", slug: "pour-femme" },
    }),
    prisma.category.upsert({
      where: { slug: "unisex" },
      update: {},
      create: { name: "Unisex", slug: "unisex" },
    }),
  ]);

  const products = [
    {
      name: "Noir Élégance",
      slug: "noir-elegance",
      description:
        "A sophisticated blend of dark woods and amber, crafted for the modern gentleman who commands attention without words.",
      price: 2450,
      comparePrice: 2890,
      imageUrl: "https://picsum.photos/seed/noir-elegance/800/1000",
      images: JSON.stringify([
        "https://picsum.photos/seed/noir-elegance-2/800/1000",
        "https://picsum.photos/seed/noir-elegance-3/800/1000",
      ]),
      stock: 24,
      isFeatured: true,
      volume: "100ml",
      gender: "Men",
      categoryId: categories[0].id,
      notes: JSON.stringify({
        top: ["Bergamot", "Black Pepper", "Cardamom"],
        heart: ["Iris", "Leather", "Cedarwood"],
        base: ["Amber", "Patchouli", "Musk"],
      }),
    },
    {
      name: "Velours Rose",
      slug: "velours-rose",
      description:
        "An enchanting floral bouquet wrapped in soft musk and vanilla, evoking timeless femininity and grace.",
      price: 2680,
      comparePrice: null,
      imageUrl: "https://picsum.photos/seed/velours-rose/800/1000",
      images: JSON.stringify([
        "https://picsum.photos/seed/velours-rose-2/800/1000",
      ]),
      stock: 18,
      isFeatured: true,
      volume: "50ml",
      gender: "Women",
      categoryId: categories[1].id,
      notes: JSON.stringify({
        top: ["Rose Petals", "Peony", "Lychee"],
        heart: ["Jasmine", "Magnolia", "Violet"],
        base: ["White Musk", "Vanilla", "Sandalwood"],
      }),
    },
    {
      name: "Lumière Dorée",
      slug: "lumiere-doree",
      description:
        "Golden citrus meets warm amber in this luminous unisex fragrance, perfect for day and evening wear.",
      price: 2190,
      comparePrice: 2490,
      imageUrl: "https://picsum.photos/seed/lumiere-doree/800/1000",
      images: JSON.stringify([]),
      stock: 30,
      isFeatured: true,
      volume: "100ml",
      gender: "Unisex",
      categoryId: categories[2].id,
      notes: JSON.stringify({
        top: ["Mandarin", "Grapefruit", "Neroli"],
        heart: ["Orange Blossom", "Jasmine", "Honey"],
        base: ["Amber", "Tonka Bean", "Vetiver"],
      }),
    },
    {
      name: "Sable Mystique",
      slug: "sable-mystique",
      description:
        "Oriental spices dance with smoky oud in this captivating scent for those who embrace the extraordinary.",
      price: 3200,
      comparePrice: null,
      imageUrl: "https://picsum.photos/seed/sable-mystique/800/1000",
      images: JSON.stringify([
        "https://picsum.photos/seed/sable-mystique-2/800/1000",
      ]),
      stock: 12,
      isFeatured: true,
      volume: "50ml",
      gender: "Unisex",
      categoryId: categories[2].id,
      notes: JSON.stringify({
        top: ["Saffron", "Cinnamon", "Pink Pepper"],
        heart: ["Oud", "Rose", "Incense"],
        base: ["Ambergris", "Leather", "Benzoin"],
      }),
    },
    {
      name: "Côte Marine",
      slug: "cote-marine",
      description:
        "Fresh sea breeze and sun-warmed skin captured in a bottle — effortless elegance for the discerning man.",
      price: 1980,
      comparePrice: null,
      imageUrl: "https://picsum.photos/seed/cote-marine/800/1000",
      images: JSON.stringify([]),
      stock: 22,
      isFeatured: false,
      volume: "100ml",
      gender: "Men",
      categoryId: categories[0].id,
      notes: JSON.stringify({
        top: ["Sea Salt", "Lemon", "Mint"],
        heart: ["Lavender", "Geranium", "Seaweed"],
        base: ["Driftwood", "Amber", "White Musk"],
      }),
    },
    {
      name: "Jardin Secret",
      slug: "jardin-secret",
      description:
        "A hidden garden of white florals and green leaves, whispering secrets of romance and desire.",
      price: 2750,
      comparePrice: 3100,
      imageUrl: "https://picsum.photos/seed/jardin-secret/800/1000",
      images: JSON.stringify([
        "https://picsum.photos/seed/jardin-secret-2/800/1000",
      ]),
      stock: 15,
      isFeatured: true,
      volume: "50ml",
      gender: "Women",
      categoryId: categories[1].id,
      notes: JSON.stringify({
        top: ["Green Leaves", "Pear", "Freesia"],
        heart: ["Tuberose", "Gardenia", "Lily of the Valley"],
        base: ["Cashmere Wood", "Musk", "Heliotrope"],
      }),
    },
  ];

  for (const product of products) {
    // Stock lives on the variants (re-seeding must not reset it).
    const { stock: _stock, ...productUpdate } = product;
    void _stock;
    const saved = await prisma.product.upsert({
      where: { slug: product.slug },
      update: productUpdate,
      create: product,
    });

    // The storefront only shows products that have at least one size.
    const variantCount = await prisma.productVariant.count({
      where: { productId: saved.id },
    });
    if (variantCount === 0) {
      await prisma.productVariant.create({
        data: {
          productId: saved.id,
          size: product.volume ?? "Standard",
          price: product.price,
          stock: product.stock,
          isDefault: true,
          sortOrder: 0,
        },
      });
    }
  }

  await prisma.siteSettings.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      storeName: "POTION",
      tagline: "",
      heroTitle: "Welcome to POTION",
      heroSubtitle: "",
      aboutText: "",
      // Contact details are left blank on purpose: set them in Admin → Settings.
      // (Fake numbers/links would be shown to customers as real ones.)
      phone: "",
      email: "",
      whatsapp: "",
      address: "",
      instagram: "",
      facebook: "",
    },
  });

  console.log("Seed completed successfully");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
