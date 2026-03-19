import { PrismaClient } from '@prisma/client';
import { NextResponse } from 'next/server';

const prisma = new PrismaClient();

// 1. Saved Message ko wapas laane ke liye (GET)
export async function GET() {
  try {
    // ID 1 wala template check karo
    const template = await prisma.messageTemplate.findUnique({
      where: { id: 1 },
    });
    
    // Agar template nahi milta toh khali content bhejo
    return NextResponse.json(template || { content: "" });
  } catch (error) {
    console.error("GET Template Error:", error);
    return NextResponse.json({ error: "Database se message nahi mil saka" }, { status: 500 });
  }
}

// 2. Naya Message Save ya Update karne ke liye (POST)
export async function POST(req: Request) {
  try {
    const { content } = await req.json();
    
    // Upsert: Agar ID 1 hai toh update karo, warna pehli baar create karo
    const template = await prisma.messageTemplate.upsert({
      where: { id: 1 },
      update: { content },
      create: { id: 1, content },
    });
    
    return NextResponse.json(template);
  } catch (error) {
    console.error("POST Template Error:", error);
    return NextResponse.json({ error: "Message save karne mein galti hui" }, { status: 500 });
  }
}