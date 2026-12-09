import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { dealerAuth } from "@/lib/auth-dealer";

// CRM integration settings (webhook URL + API key) are managed by TestDriveFirst admins on the admin
// Dealers page. They are never returned to, or accepted from, the dealer portal: a sales
// executive could otherwise read the key or point every lead at their own server.
const PRIVATE_FIELDS = ["crmWebhookUrl", "crmApiKey", "crmApiKeyType"] as const;

async function getDealer(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      adminDealer: true,
      dealer:      true,
    },
  });
  return user?.adminDealer ?? user?.dealer ?? null;
}

function publicView<T extends Record<string, unknown>>(dealer: T) {
  const out: Record<string, unknown> = { ...dealer };
  for (const f of PRIVATE_FIELDS) delete out[f];
  return out;
}

export async function GET() {
  const session = await dealerAuth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id as string;
  const dealer = await getDealer(userId);
  if (!dealer) return NextResponse.json({ error: "No dealer profile" }, { status: 404 });
  return NextResponse.json(publicView(dealer));
}

export async function PUT(req: NextRequest) {
  const session = await dealerAuth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if ((session.user as any).role !== "DEALER_ADMIN") {
    return NextResponse.json({ error: "Only the dealer admin can edit the dealership profile" }, { status: 403 });
  }
  const userId = (session.user as any).id as string;
  const dealer = await getDealer(userId);
  if (!dealer) return NextResponse.json({ error: "No dealer profile" }, { status: 404 });

  const body = await req.json();
  const { phone, managerName, managerPhone, address, businessHours } = body;

  const updated = await prisma.dealer.update({
    where: { id: dealer.id },
    data: {
      ...(phone          !== undefined ? { phone }          : {}),
      ...(managerName    !== undefined ? { managerName }    : {}),
      ...(managerPhone   !== undefined ? { managerPhone }   : {}),
      ...(address        !== undefined ? { address }        : {}),
      ...(businessHours  !== undefined ? { businessHours }  : {}),
    },
  });

  return NextResponse.json(publicView(updated));
}
