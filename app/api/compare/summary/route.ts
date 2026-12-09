import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import prisma from "@/lib/prisma";
import { rateLimit, clientIp } from "@/lib/rate-limit";

// Public, unauthenticated endpoint that spends LLM credit, so:
//  - it only accepts IDs of published vehicles (no free-text prompt from the browser),
//  - each pair's verdict is generated once and then served from cache,
//  - and callers are rate-limited per IP.
const cache = new Map<string, { text: string | null; at: number }>();
const TTL_MS = 7 * 24 * 60 * 60 * 1000;
const OBJECT_ID = /^[a-f0-9]{24}$/i;

async function getAnthropicClient() {
  const setting = await prisma.setting.findUnique({ where: { key: "anthropic_api_key" } }).catch(() => null);
  const apiKey = setting?.value || process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("no key");
  return new Anthropic({ apiKey });
}

export async function POST(req: NextRequest) {
  try {
    const { id1, id2 } = await req.json().catch(() => ({}));
    if (typeof id1 !== "string" || typeof id2 !== "string" || !OBJECT_ID.test(id1) || !OBJECT_ID.test(id2) || id1 === id2) {
      return NextResponse.json({ error: "Two vehicle ids required" }, { status: 400 });
    }

    const key = [id1, id2].sort().join(":");
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < TTL_MS) {
      return NextResponse.json({ result: hit.text }, { headers: { "Cache-Control": "public, s-maxage=86400" } });
    }

    if (!rateLimit(`compare-summary:${clientIp(req)}`, 20, 60 * 60 * 1000)) {
      return NextResponse.json({ result: null }, { status: 429 });
    }

    const vehicles = await prisma.vehicle.findMany({
      where: { id: { in: [id1, id2] }, status: "PUBLISHED" },
      select: { id: true, name: true, brand: { select: { name: true } } },
    });
    if (vehicles.length !== 2) return NextResponse.json({ error: "Unknown vehicle" }, { status: 404 });
    const byId = new Map(vehicles.map((v) => [v.id, `${v.brand.name} ${v.name}`]));

    const client = await getAnthropicClient();
    const message = await client.messages.create({
      model: "claude-opus-4-8",
      max_tokens: 300,
      system: "You are an expert Indian automotive journalist. Write short, factual, balanced comparison verdicts. Never hallucinate specs.",
      messages: [{
        role: "user",
        content: `Write a 2-sentence comparison verdict between ${byId.get(id1)} and ${byId.get(id2)} for Indian buyers. Mention which is better for value, features, or a specific use case. Be direct and helpful.`,
      }],
    });

    const textBlock = message.content.find((b) => b.type === "text");
    const result = (textBlock && "text" in textBlock ? textBlock.text : "").trim() || null;
    cache.set(key, { text: result, at: Date.now() });
    return NextResponse.json({ result }, { headers: { "Cache-Control": "public, s-maxage=86400" } });
  } catch {
    return NextResponse.json({ result: null });
  }
}
