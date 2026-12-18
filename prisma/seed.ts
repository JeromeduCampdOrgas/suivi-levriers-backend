import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL n'est pas définie.");
}

const adapter = new PrismaPg({
  connectionString,
  ssl: {
    rejectUnauthorized: false,
  },
});

const prisma = new PrismaClient({ adapter });

const tracks = [
  { slug: "mont-de-marsan", name: "Mont-de-Marsan", surface: "GRASS", distances: [254, 380, 465] },
  { slug: "pleyber-christ", name: "Pleyber-Christ", surface: "GRASS", distances: [285, 360, 500] },
  { slug: "meulan", name: "Meulan", surface: "GRASS", distances: [275, 350, 552] },
  { slug: "mannevillette", name: "Mannevillette", surface: "GRASS", distances: [280, 346, 470] },
  { slug: "laferte-sur-amance", name: "Laferté-sur-Amance", surface: "GRASS", distances: [275, 340, 500, 560] },
  { slug: "liguge", name: "Ligugé", surface: "GRASS", distances: [369, 505] },
  { slug: "saint-jean-d-angely", name: "Saint-Jean-d'Angély", surface: "GRASS", distances: [281, 340, 468] },
  { slug: "montauban", name: "Montauban", surface: "SAND", distances: [280, 350, 480] },
  { slug: "monteux", name: "Monteux", surface: "SAND", distances: [250, 318, 442] },
  { slug: "yzeure", name: "Yzeure", surface: "SAND", distances: [280, 357, 482] },
  { slug: "perpignan", name: "Perpignan", surface: "SAND", distances: [230, 302, 405] },
  { slug: "chatillon-la-palud", name: "Châtillon-la-Palud", surface: "SAND", distances: [280, 340, 470] },
  { slug: "liverdy", name: "Liverdy", surface: "SAND", distances: [280, 365, 480] },
  { slug: "grillemont", name: "Grillemont", surface: "SAND", distances: [288, 510] },
  { slug: "toulouse", name: "Toulouse", surface: "SAND", distances: [276, 347, 477] },
  { slug: "le-caillevat", name: "Le Caillevat", surface: "SAND", distances: [275, 341, 476] },
] as const;

async function inspectExistingTracks() {
  let existingTracks = 0;
  let missingTracks = 0;
  let existingDistances = 0;
  let missingDistances = 0;

  for (const track of tracks) {
    const existing = await prisma.track.findUnique({
      where: { slug: track.slug },
      include: { distances: true },
    });

    if (!existing) {
      missingTracks++;
      missingDistances += track.distances.length;
      console.log(`PISTE À CRÉER : ${track.name}`);
      continue;
    }

    if (
      existing.name !== track.name ||
      existing.surface !== track.surface
    ) {
      throw new Error(
        `Incohérence pour ${track.slug} : nom ou surface différent. ` +
        `Attendu : ${track.name} (${track.surface}), ` +
        `existant : ${existing.name} (${existing.surface}).`
      );
    }

    existingTracks++;

    if (!existing.isActive) {
      console.warn(`ATTENTION : la piste ${track.name} est inactive. Elle ne sera pas réactivée.`);
    }

    for (const distance of track.distances) {
      const found = existing.distances.some(
        (item) => item.distanceMeters === distance
      );

      if (found) {
        existingDistances++;
      } else {
        missingDistances++;
      }
    }
  }

  return {
    existingTracks,
    missingTracks,
    existingDistances,
    missingDistances,
  };
}

async function main() {
  const apply = process.argv.includes("--apply");
  const distanceCount = tracks.reduce(
    (total, track) => total + track.distances.length,
    0
  );

  console.log(`Mode : ${apply ? "APPLICATION" : "VÉRIFICATION"}`);
  console.log(`Pistes prévues : ${tracks.length}`);
  console.log(`Distances prévues : ${distanceCount}`);

  const report = await inspectExistingTracks();

  console.log("\nBilan de vérification :");
  console.log(`Pistes déjà présentes : ${report.existingTracks}`);
  console.log(`Pistes à créer : ${report.missingTracks}`);
  console.log(`Distances déjà présentes : ${report.existingDistances}`);
  console.log(`Distances à créer : ${report.missingDistances}`);

  if (!apply) {
    console.log("\nAucune écriture effectuée.");
    console.log("Pour autoriser les créations : npx tsx prisma/seed.ts --apply");
    return;
  }

  await prisma.$transaction(async (tx) => {
    for (const track of tracks) {
      const savedTrack = await tx.track.upsert({
        where: { slug: track.slug },
        create: {
          slug: track.slug,
          name: track.name,
          surface: track.surface,
        },
        update: {},
      });

      for (const distance of track.distances) {
        await tx.trackDistance.upsert({
          where: {
            trackId_distanceMeters: {
              trackId: savedTrack.id,
              distanceMeters: distance,
            },
          },
          create: {
            trackId: savedTrack.id,
            distanceMeters: distance,
          },
          update: {},
        });
      }
    }
  }, { maxWait: 10000, timeout: 30000 });

  console.log("\nInitialisation terminée.");
  console.log(`${tracks.length} pistes et ${distanceCount} distances traitées.`);
}

main()
  .catch((error) => {
    console.error("Erreur pendant le seed :", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });