"use server"
import { PrismaClient } from '@prisma/client';
import axios from 'axios';

const prisma = new PrismaClient();

// --- 1. Improved Email Extraction (With Realistic Headers) ---
async function extractEmailFromWebsite(url: string) {
  if (!url || url === "" || url === "N/A") return null;
  const targetUrl = url.startsWith('http') ? url : `https://${url}`;

  try {
    const response = await axios.get(targetUrl, { 
        timeout: 30000, 
        headers: { 
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        } 
    });
    const html = response.data;
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;
    const matches = html.match(emailRegex);

    if (matches) {
      const validEmails = matches.filter((email: string) => 
        !/\.(png|jpg|jpeg|gif|svg|webp|pdf|js|css)$/i.test(email)
      );
      return validEmails.length > 0 ? validEmails[0].toLowerCase() : null;
    }
    return null;
  } catch (error) {
    return null;
  }
}

// --- 2. Main Lead Hunting Action (Fully Dynamic) ---
export async function huntLeadsAction(category: string, country: string, city: string) {
  try {
    const apiKey = process.env.SERPER_API_KEY;
    if (!apiKey) return { success: false, error: "API Key missing" };

    // --- DYNAMIC QUERY LOGIC ---
    // Agar city di hai to city use hogi, warna sirf category aur country
    const finalLocation = city && city.trim() !== "" ? `${city}, ${country}` : country;
    const searchQuery = `${category} in ${finalLocation}`;
    
    console.log(`🚀 HUNTING STARTED: Searching for "${searchQuery}"`);

    const response = await fetch('https://google.serper.dev/places', {
      method: 'POST',
      headers: { 'X-API-KEY': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        q: searchQuery, 
        num: 100, 
        page: 1, 
        gl: country.toLowerCase() === 'uae' ? 'ae' : 'us' 
      }),
    });

    const data = await response.json();
    if (!data.places || data.places.length === 0) {
        console.log("❌ No results from Google Serper");
        return { success: false, error: "No businesses found for this search." };
    }

    let savedCount = 0;
    let skippedCount = 0;
    let noEmailCount = 0;

    for (const biz of data.places) {
      // --- STEP 1: DUPLICATE CHECK (Only skip if BOTH website and name match) ---
      const isDuplicate = await prisma.lead.findFirst({
        where: {
          AND: [
            { companyName: biz.title },
            { website: biz.website || "NOT_PROVIDED" }
          ]
        }
      });

      if (isDuplicate) {
        skippedCount++;
        continue; 
      }

      // --- STEP 2: EMAIL EXTRACTION ---
      let foundEmail = null;
      if (biz.website) {
        foundEmail = await extractEmailFromWebsite(biz.website);
      }

      // --- STEP 3: NO EMAIL CHECK ---
      if (!foundEmail) {
        noEmailCount++;
        continue; 
      }

      // --- STEP 4: SAVE ---
      try {
        await prisma.lead.create({
          data: {
            companyName: biz.title || "Unknown",
            companyAddress: biz.address || "N/A",
            category: category, // Form se ayi hui category
            country: country,   // Form se aya hua country
            city: city || "N/A",
            website: biz.website || "",
            phone: biz.phoneNumber || "N/A",
            email: foundEmail,
            contactPerson: "Business Owner",
            status: "pending"
          }
        });
        savedCount++;
        console.log(`✅ Saved: ${biz.title}`);
      } catch (e: any) {
        console.log(`⏩ DB Skip: ${biz.title}`);
      }
    }

    return { 
      success: true, 
      message: `Hunt Done! Found: ${data.places.length}, Saved: ${savedCount}, Skipped: ${skippedCount}, No Email: ${noEmailCount}` 
    };

  } catch (error) {
    console.error("❌ Hunt Error:", error);
    return { success: false, error: "Server error" };
  }
}