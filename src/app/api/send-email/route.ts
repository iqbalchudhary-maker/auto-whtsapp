import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(req: Request) {
  try {
    const { leads, subject, messageTemplate } = await req.json();

    // 1. SMTP Configuration (Direct values for testing if .env fails)
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        // Agar .env kaam nahi kar raha, to temporary taur par yahan direct likhen
        user: process.env.GMAIL_USER || 'iqbalchudahry@gmail.com', 
        pass: process.env.GMAIL_PASS // ⚠️ Spaces ke baghair 16-digit code hona chahiye
      }
    });

    // 2. Connection Test with detailed logs
    try {
      console.log("--- SMTP DEBUG START ---");
      console.log("User:", process.env.GMAIL_USER);
      // Password ki length check karein (16 honi chahiye)
      console.log("Pass Length:", process.env.GMAIL_PASS?.replace(/\s+/g, '').length); 
      
      await transporter.verify();
      console.log("✅ SMTP Connection Ready");
    } catch (err: any) {
      console.error("❌ SMTP Verification Failed!");
      console.error("Error Message:", err.message);
      return NextResponse.json({ 
        error: "Gmail Auth Failed", 
        details: err.message 
      }, { status: 401 });
    }

    // 3. Personalized Bulk Sending
    const emailPromises = leads.map(async (lead: any) => {
      // Name placeholder replacement
      const nameToUse = lead.contactPerson && lead.contactPerson !== 'Business Owner' 
                        ? lead.contactPerson 
                        : (lead.companyName || 'Business Owner');
      
      const personalizedMsg = messageTemplate.replace('[Name]', nameToUse);

      return transporter.sendMail({
        from: `"Ghulam Abbas Bhatti" <${process.env.GMAIL_USER}>`,
        to: lead.email,
        subject: subject,
        html: `
          <div style="font-family: Arial, sans-serif; font-size: 14px; color: #333; line-height: 1.6;">
            ${personalizedMsg.replace(/\n/g, '<br>')}
          </div>
        `
      });
    });

    const results = await Promise.allSettled(emailPromises);
    const successful = results.filter(r => r.status === 'fulfilled').length;
    const failed = results.filter(r => r.status === 'rejected').length;

    console.log(`📊 Stats: ${successful} Sent, ${failed} Failed`);

    return NextResponse.json({ 
      success: true, 
      message: `${successful} emails sent!`,
      failedCount: failed 
    });

  } catch (error: any) {
    console.error("❌ Global Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}