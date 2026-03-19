import { PrismaClient } from '@prisma/client';
import { NextResponse } from 'next/server';

const prisma = new PrismaClient();

// 1. DELETE LEAD
export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);
    await prisma.lead.delete({ where: { id } });
    return NextResponse.json({ message: "Lead deleted successfully" });
  } catch (error) {
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}

// 2. UPDATE/EDIT LEAD
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const id = parseInt(params.id);
    const body = await req.json();
    
    const updatedLead = await prisma.lead.update({
      where: { id },
      data: {
        companyName: body.companyName,
        phone: body.phone,
        notes: body.notes,
        status: body.status
      }
    });
    
    return NextResponse.json(updatedLead);
  } catch (error) {
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}