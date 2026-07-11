import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import prisma from "@/lib/prisma";

async function getAnthropicClient() {
  const setting = await prisma.setting.findUnique({ where: { key: "anthropic_api_key" } }).catch(() => null);
  const apiKey = setting?.value || process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("no key");
  return new Anthropic({ apiKey });
}

export async function POST(req: NextRequest) {
  try {
    const { vehicle1, vehicle2 } = await req.json();
    if (!vehicle1 || !vehicle2) return NextResponse.json({ error: "missing" }, { status: 400 });

    const client = await getAnthropicClient();
    const message = await client.messages.create({
      model: "claude-opus-4-8",
      max_tokens: 300,
      system: "You are an expert Indian automotive journalist. Write short, factual, balanced comparison verdicts. Never hallucinate specs.",
      messages: [{
        role: "user",
        content: `Write a 2-sentence comparison verdict between ${vehicle1} and ${vehicle2} for Indian buyers. Mention which is better for value, features, or a specific use case. Be direct and helpful.`,
      }],
    });

    const textBlock = message.content.find((b) => b.type === "text");
    const result = (textBlock && "text" in textBlock ? textBlock.text : "").trim();
    return NextResponse.json({ result }, { headers: { "Cache-Control": "public, s-maxage=3600" } });
  } catch {
    return NextResponse.json({ result: null });
  }
}
