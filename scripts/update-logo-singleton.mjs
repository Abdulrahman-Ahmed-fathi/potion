import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function run() {
  const settings = await prisma.siteSettings.findUnique({ where: { id: "singleton" } });
  if (settings) {
    await prisma.siteSettings.update({
      where: { id: "singleton" },
      data: {
        logoUrl: settings.logoUrl && settings.logoUrl.trim() !== "" ? settings.logoUrl : "/potion-logo.png",
        logoLightUrl: settings.logoLightUrl || "/potion-logo-light.png",
        logoWidth: settings.logoWidth || 1024,
        logoHeight: settings.logoHeight || 372,
      },
    });
    console.log("SiteSettings singleton updated successfully with default logo assets");
  }
  await prisma.$disconnect();
}

run().catch(console.error);
