import "reflect-metadata";
import { PrismaClient } from "@prisma/client";
import { ParityService } from "aida-service";

const ROUNDS = Number(process.env.ROUNDS ?? 200);
const PERIOD = { periodYear: 2026, periodMonth: 1 };

type Clerk = { name: string; periodDay: number };

const CLERKS: Clerk[] = [
  { name: "monthly", periodDay: 0 },
  { name: "day-one", periodDay: 1 },
  { name: "day-two", periodDay: 2 },
];

/** Notes what the service sees and does, without changing its queries or their order. */
function listen(prisma: PrismaClient, clerk: Clerk, sounds: string[]) {
  return prisma.$extends({
    query: {
      parityAncSubmission: {
        async findFirst({ args, query }) {
          const row = await query(args);
          const clear = clerk.periodDay === 0 ? "finds-no-days" : "finds-no-month";
          sounds.push(`${clerk.name}-${row ? "is-refused" : clear}`);
          return row;
        },
        async create({ args, query }) {
          const row = await query(args);
          sounds.push(`${clerk.name}-saves`);
          return row;
        },
      },
    },
  });
}

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  await prisma.parityAncSubmission.deleteMany();
  await prisma.parityDistrict.deleteMany();
  await prisma.parityFacilityType.deleteMany();

  const district = await prisma.parityDistrict.create({ data: { name: "Example district" } });
  const block = await prisma.parityBlock.create({ data: { name: "Example block", districtId: district.id } });
  const region = await prisma.parityRegion.create({ data: { name: "Example region", blockId: block.id } });
  const type = await prisma.parityFacilityType.create({ data: { code: "EX", label: "Example" } });

  let mixed = 0;
  let example: string[] = [];
  for (let round = 0; round < ROUNDS; round++) {
    const facility = await prisma.parityFacility.create({
      data: { name: `Facility ${round}`, regionId: region.id, facilityTypeId: type.id },
    });
    const sounds: string[] = [];
    await Promise.allSettled(
      CLERKS.map((clerk) => {
        const service = new ParityService(listen(prisma, clerk, sounds) as never);
        return service.createSubmission({ facilityId: facility.id, ...PERIOD, periodDay: clerk.periodDay });
      }),
    );
    const rows = await prisma.parityAncSubmission.findMany({ where: { facilityId: facility.id } });
    const broken = rows.some((row) => row.periodDay === 0) && rows.some((row) => row.periodDay > 0);
    if (broken) mixed += 1;
    if (example.length === 0 || (broken && mixed === 1)) example = sounds;
  }

  console.log(`${mixed} of ${ROUNDS} rounds stored a monthly and a daily return for the same month.`);
  console.log(`One round went like this: ${example.join(", ")}`);
  await prisma.$disconnect();
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
