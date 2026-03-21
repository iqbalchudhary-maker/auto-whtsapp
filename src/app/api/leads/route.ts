import { PrismaClient } from '@prisma/client';
import { NextResponse } from 'next/server';

const prisma = new PrismaClient();

// 1. Saari leads fetch karne ke liye (Dashboard par dikhane ke liye)
export async function GET() {
  try {
    const leads = await prisma.lead.findMany({
      orderBy: { createdAt: 'desc' }
    });
    return NextResponse.json(leads);
  } catch (error) {
    console.error("Fetch Error:", error);
    return NextResponse.json({ error: "Leads fetch nahi ho saken" }, { status: 500 });
  }
}

// 2. Selected leads ka status badal kar 'queued' karne ke liye
export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { ids, status } = body;

    if (!ids || !Array.isArray(ids)) {
      return NextResponse.json({ error: "Invalid IDs provided" }, { status: 400 });
    }

    // Ye query selected IDs ka status badal kar 'queued' kar degi
    const updatedLeads = await prisma.lead.updateMany({
      where: {
        id: { in: ids }
      },
      data: {
        status: status // Frontend se 'queued' bheja jayega
      }
    });

    return NextResponse.json({ 
      success: true, 
      count: updatedLeads.count 
    });

  } catch (error) {
    console.error("Update Error:", error);
    return NextResponse.json({ error: "Status update nahi ho saka" }, { status: 500 });
  }
}