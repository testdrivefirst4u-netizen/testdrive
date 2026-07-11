import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { slugify } from "@/lib/slugify";
import { toStringOrNull } from "@/lib/vehicle-fields";
import { pingIndexNow, vehicleTypeToPath } from "@/lib/indexnow";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const type = searchParams.get("type") || "";
    const brandId = searchParams.get("brandId") || "";

    const where: any = {};
    if (search) where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { slug: { contains: search, mode: "insensitive" } },
      { brand: { name: { contains: search, mode: "insensitive" } } },
    ];
    if (status) where.status = status;
    if (type) where.type = type;
    if (brandId) where.brandId = brandId;

    const [vehicles, total] = await Promise.all([
      prisma.vehicle.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { updatedAt: "desc" },
        include: {
          brand: { select: { name: true, logo: true } },
          category: { select: { name: true } },
          images: { orderBy: { sortOrder: "asc" }, take: 1 },
          _count: { select: { variants: true, images: true } },
        },
      }),
      prisma.vehicle.count({ where }),
    ]);

    return NextResponse.json({ vehicles, total, page, pages: Math.ceil(total / limit) });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to fetch vehicles" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const {
      name, brandId, categoryId, type, description, shortDescription,
      priceMin, priceMax, priceDisplay, exShowroomPrice, onRoadPrice,
      launchDate, isUpcoming, isPopular, isElectric, isNew,
      featured, availabilityStatus,
      featuredImage, featuredFileId,
      batteryCapacity, chargingTime, fastCharging, range, motorPower, motorTorque,
      acChargingTime, dcChargingTime, chargingPortType,
      bodyType, segment, mileage, topSpeed, engine, power, torque,
      acceleration, drivetrainType, seatingCapacity,
      overview, keyHighlights, pros, cons, brochureUrl, brochureFileId, videoUrl,
      vehicleWarranty, batteryWarranty,
      status, sortOrder,
    } = body;

    if (!name || !brandId || !categoryId || !type) {
      return NextResponse.json({ error: "Name, brand, category and type are required" }, { status: 400 });
    }

    const rawSlug = body.slug ? slugify(body.slug) : slugify(name);
    const seo = body.seo;

    const vehicleData = (slug: string) => ({
      name, slug, brandId, categoryId, type,
      description, shortDescription,
      priceMin: priceMin ? parseFloat(priceMin) : null,
      priceMax: priceMax ? parseFloat(priceMax) : null,
      priceDisplay,
      exShowroomPrice: exShowroomPrice ? parseFloat(exShowroomPrice) : null,
      onRoadPrice: onRoadPrice ? parseFloat(onRoadPrice) : null,
      launchDate: launchDate ? new Date(launchDate) : null,
      isUpcoming: !!isUpcoming, isPopular: !!isPopular, isElectric: !!isElectric, isNew: !!isNew,
      featured: !!featured,
      availabilityStatus: availabilityStatus || "available",
      featuredImage: featuredImage || null,
      featuredFileId: featuredFileId || null,
      batteryCapacity: toStringOrNull(batteryCapacity), chargingTime: toStringOrNull(chargingTime),
      fastCharging: !!fastCharging, range: toStringOrNull(range),
      motorPower: toStringOrNull(motorPower), motorTorque: toStringOrNull(motorTorque),
      acChargingTime: toStringOrNull(acChargingTime), dcChargingTime: toStringOrNull(dcChargingTime),
      chargingPortType: toStringOrNull(chargingPortType),
      bodyType, segment,
      mileage: toStringOrNull(mileage), topSpeed: toStringOrNull(topSpeed),
      engine: toStringOrNull(engine), power: toStringOrNull(power), torque: toStringOrNull(torque),
      acceleration: toStringOrNull(acceleration), drivetrainType,
      seatingCapacity: seatingCapacity ? parseInt(seatingCapacity) : null,
      overview, keyHighlights, pros, cons,
      brochureUrl, brochureFileId, videoUrl,
      vehicleWarranty: toStringOrNull(vehicleWarranty), batteryWarranty: toStringOrNull(batteryWarranty),
      status: status || "DRAFT",
      sortOrder: sortOrder || 0,
    });

    // Try to create with the requested slug; on unique-conflict retry with -1, -2, …
    let vehicle;
    let counter = 0;
    while (true) {
      const slug = counter === 0 ? rawSlug : `${rawSlug}-${counter}`;
      try {
        vehicle = await prisma.vehicle.create({
          data: vehicleData(slug),
          include: { brand: { select: { name: true, slug: true } }, category: { select: { name: true } } },
        });
        break;
      } catch (e: any) {
        if (e.code === "P2002" && counter < 20) { counter++; continue; }
        throw e;
      }
    }

    if (seo) {
      const seoFields: Record<string, string> = {};
      for (const k of ["metaTitle", "metaDescription", "metaKeywords", "canonicalUrl", "ogTitle", "ogDescription", "ogImage"]) {
        if (seo[k]) seoFields[k] = seo[k];
      }
      if (Object.keys(seoFields).length) {
        try {
          await prisma.seo.upsert({
            where: { vehicleId: vehicle.id },
            update: seoFields,
            create: { vehicleId: vehicle.id, ...seoFields },
          });
        } catch (e) {
          console.error("SEO save error:", e);
        }
      }
    }

    if (vehicle.status === "PUBLISHED") {
      pingIndexNow([`/${vehicleTypeToPath(vehicle.type)}/${vehicle.brand.slug}/${vehicle.slug}`]).catch(() => {});
    }

    return NextResponse.json(vehicle, { status: 201 });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: "Failed to create vehicle" }, { status: 500 });
  }
}
