import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { toStringOrNull } from "@/lib/vehicle-fields";
import { slugify } from "@/lib/slugify";
import { pingIndexNow, vehicleTypeToPath } from "@/lib/indexnow";

// Save SEO for a vehicle. The Seo model shares one collection across vehicles/brands/news/blogs
// via 4 optional FKs, each unique but only ever one set per row — the underlying MongoDB
// indexes are partial (see prisma/schema.prisma comment on Seo), so this upsert only conflicts
// with another row that has the SAME vehicleId, not with brand/news/blog rows.
async function saveSeo(vehicleId: string, seo: Record<string, any>) {
  const fields: Record<string, string> = {};
  for (const k of ["metaTitle", "metaDescription", "metaKeywords", "canonicalUrl", "ogTitle", "ogDescription", "ogImage"]) {
    if (seo[k]) fields[k] = seo[k];
  }
  if (!Object.keys(fields).length) return;

  try {
    await prisma.seo.upsert({
      where: { vehicleId },
      update: fields,
      create: { vehicleId, ...fields },
    });
  } catch (e) {
    // SEO save failing should not block the vehicle save
    console.error("SEO save error:", e);
  }
}

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const vehicle = await prisma.vehicle.findUnique({
      where: { id },
      include: {
        brand: true,
        category: true,
        variants: { orderBy: { sortOrder: "asc" } },
        images: { orderBy: { sortOrder: "asc" } },
        colours: { orderBy: { sortOrder: "asc" } },
        specGroups: { include: { group: true, specValues: { include: { specItem: true } } } },
        features: { orderBy: { sortOrder: "asc" } },
        faqs: { orderBy: { sortOrder: "asc" } },
        seo: true,
      },
    });
    if (!vehicle) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(vehicle);
  } catch {
    return NextResponse.json({ error: "Failed to fetch vehicle" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();
    const {
      name, slug, brandId, categoryId, type, description, shortDescription,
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

    const seo = body.seo;

    // MongoDB Atlas free/shared tiers cap update pipelines at 50 stages, and Prisma's Mongo
    // connector emits roughly one stage per nullable field it has to conditionally set/unset.
    // This model has 50+ updatable fields, so a single update() call can exceed that cap
    // ("Pipeline length greater than 50 not supported") — split into smaller sequential
    // updates instead, each comfortably under the limit.
    await prisma.vehicle.update({
      where: { id },
      data: {
        name, brandId, categoryId, type,
        slug: slug ? slugify(slug) : undefined,
        description, shortDescription,
        priceMin: priceMin ? parseFloat(priceMin) : null,
        priceMax: priceMax ? parseFloat(priceMax) : null,
        priceDisplay,
        exShowroomPrice: exShowroomPrice ? parseFloat(exShowroomPrice) : null,
        onRoadPrice: onRoadPrice ? parseFloat(onRoadPrice) : null,
        launchDate: launchDate ? new Date(launchDate) : null,
        isUpcoming: !!isUpcoming, isPopular: !!isPopular, isElectric: !!isElectric, isNew: !!isNew,
      },
    });

    await prisma.vehicle.update({
      where: { id },
      data: {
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
      },
    });

    const vehicle = await prisma.vehicle.update({
      where: { id },
      data: {
        engine: toStringOrNull(engine), power: toStringOrNull(power), torque: toStringOrNull(torque),
        acceleration: toStringOrNull(acceleration), drivetrainType,
        seatingCapacity: seatingCapacity ? parseInt(seatingCapacity) : null,
        overview, keyHighlights, pros, cons,
        brochureUrl, brochureFileId, videoUrl,
        vehicleWarranty: toStringOrNull(vehicleWarranty), batteryWarranty: toStringOrNull(batteryWarranty),
        status, sortOrder,
      },
    });

    if (seo) {
      await saveSeo(id, seo);
    }

    if (vehicle.status === "PUBLISHED") {
      const brand = await prisma.brand.findUnique({ where: { id: vehicle.brandId }, select: { slug: true } });
      if (brand) pingIndexNow([`/${vehicleTypeToPath(vehicle.type)}/${brand.slug}/${vehicle.slug}`]).catch(() => {});
    }

    return NextResponse.json(vehicle);
  } catch (e: any) {
    if (e.code === "P2002" && e.meta?.target?.includes?.("slug")) {
      return NextResponse.json({ error: "This slug is already used by another vehicle — please choose a different one." }, { status: 409 });
    }
    console.error(e);
    return NextResponse.json({ error: "Failed to update vehicle" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const body = await req.json();

    const vehicle = await prisma.vehicle.update({ where: { id }, data: body });
    return NextResponse.json(vehicle);
  } catch (e) {
    return NextResponse.json({ error: "Failed to update vehicle" }, { status: 500 });
  }
}

export async function DELETE(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    // Delete relations that don't cascade (onDelete: NoAction in schema)
    await Promise.all([
      prisma.seo.deleteMany({ where: { vehicleId: id } }),
      prisma.faq.deleteMany({ where: { vehicleId: id } }),
      prisma.media.deleteMany({ where: { vehicleId: id } }),
    ]);

    // variants, images, colours, specGroups → specValues, features all cascade
    await prisma.vehicle.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Vehicle delete error:", e);
    return NextResponse.json({ error: "Failed to delete vehicle" }, { status: 500 });
  }
}
