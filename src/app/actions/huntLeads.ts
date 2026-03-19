"use server"
import { PrismaClient } from '@prisma/client';
import axios from 'axios';

const prisma = new PrismaClient();

// Website se email nikalne ka function
async function extractEmailFromWebsite(url: string) {
  if (!url || url === "") return null;
  
  try {
    // 5 seconds ka timeout rakha hai taake bot phans na jaye
    const response = await axios.get(url, { timeout: 5000 });
    const html = response.data;

    // Email dhoondne ka formula (Regex)
    const emailRegex = /([a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+\.[a-zA-Z0-9._-]+)/gi;
    const matches = html.match(emailRegex);

    if (matches) {
      // Sirf wo emails rakhein jo images na hon
      const validEmails = matches.filter((email: string) => 
        !email.endsWith('.png') && 
        !email.endsWith('.jpg') && 
        !email.endsWith('.jpeg') && 
        !email.endsWith('.gif')
      );
      return validEmails.length > 0 ? validEmails[0].toLowerCase() : null;
    }
    return null;
  } catch (error) {
    console.log(`Could not crawl ${url}`);
    return null;
  }
}

export async function huntLeadsAction(category: string, country: string, city: string) {
  try {
    const apiKey = process.env.SERPER_API_KEY;
    if (!apiKey) return { success: false, error: "API Key missing" };

    const searchQuery = `${category} in ${city} ${country}`;
    
    const response = await fetch('https://google.serper.dev/places', {
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ q: searchQuery, num: 20 }),
    });

    const data = await response.json();

    if (!data.places || data.places.length === 0) {
      return { success: false, error: "No businesses found." };
    }

    const savedLeads = await Promise.all(
      data.places.map(async (biz: any) => {
        // Website crawl karke email nikalne ki koshish
        let foundEmail = null;
        if (biz.website) {
            foundEmail = await extractEmailFromWebsite(biz.website);
        }

        return prisma.lead.create({
          data: {
            companyName: biz.title || "Unknown Company",
            companyAddress: biz.address || "No Address",
            category: category,
            country: country,
            city: city || "Multiple",
            website: biz.website || "",
            phone: biz.phoneNumber || "N/A",
            email: foundEmail || "", // Agar email mil gaya to save ho jayega
            status: "pending"
          }
        });
      })
    );

    return { success: true, count: savedLeads.length };
  } catch (error) {
    console.error("Hunt Error:", error);
    return { success: false, error: "Database or API Error" };
  }
}