import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { ensureSingleSchoolUclm } from "@/lib/singleSchool";

export const runtime = "nodejs";

export async function GET() {
  await connectMongo();

  const school = await ensureSingleSchoolUclm();

  return NextResponse.json({
    items: [
      {
        id: String(school._id),
        name: school.name,
        sortOrder: school.sortOrder,
      },
    ],
  });
}
