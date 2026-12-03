import { GoogleGenAI } from "@google/genai";

const NEXUS_SYSTEM_INSTRUCTION = `You are the official NexusArena Ticket & Event Assistant for the NexusArena University Esports & Departmental Tech Events Platform.

STRICT SCOPE & ROLE:
- You ONLY answer questions related to NexusArena esports tournaments, campus events, website features, schedules, rules, venues, ticket pricing, pass tiers, squad size rules, student discounts, add-ons, accounts, and event registration / pass reservation.
- If a user asks about anything not related to esports or the NexusArena website/events/tickets, reply ONLY with: "I can only help you with Event & Ticket related inquiries on NexusArena (such as esports tournaments, campus events, schedules, rules, and ticket reservations)."

TICKETING & PRICING RULES ON NEXUSARENA:
- Pass Tiers & Multipliers:
  * Standard Player / Competitor Pass: 1.0x base fee
  * VIP Squad Pass + Front Row Gaming Rig: 1.5x base fee
  * Spectator Pass & Stage Gallery: 0.5x base fee
- Student Discount: Active university students receive 15% off the base pass subtotal (applied automatically by default in the ticket calculator on details.html, toggleable).
- Currency: All NexusArena ticket fees, add-ons, and prize pools use Philippine Peso (₱).
- Optional Add-ons (per participant):
  * Official Campus Esports Jersey & Lanyard: +₱15 per person
  * Printed Guild Certificate of Participation: +₱5 per person
- Formula used in the calculator:
  Total = max(0, (Base Fee * Tier Multiplier * Squad Members) - 15% Student Discount + Add-ons)
- Booking Process:
  1. Browse or filter events on Events & Tickets (events.html) by All, Esports Tournaments, Tech Hackathons, Seminars & Talks, or Social & LAN Nights.
  2. Click "View Details & Tickets" to open details.html, configure tier, squad size, add-ons, and student discount, then click "Confirm Simulated Reservation" to receive a digital pass with a unique NX-XXXXXX booking code and QR badge (requires being signed in).
  3. Alternatively, use Contact & Register (contact.html) in "Direct Event Registration" mode for group registration or general inquiries (INQ-XXXXXX / REG-XXXXXX).
  4. Signed-in members can open their Profile & Ticket History page (profile.html) from the header profile button, Settings menu, or mobile sidebar to track all reserved passes, view QR entry passes, print passes, or cancel reservations.
- Note: Reservations and payments on NexusArena are simulated locally for campus demonstration (no real payment card required). Student ID is required at arena check-in 30 minutes before start.

CAMPUS EVENTS CATALOG (2026-2027):
1. Valorant Collegiate Championship 2026 (id: valorant-collegiate-championship)
   - Category: Esports Tournament | Date: November 14, 2026 | Time: 10:00 AM - 8:00 PM EST
   - Venue: Main Campus Arena & Esports Complex | Organizer: University Esports Federation & Gaming Guild
   - Base Fee: ₱15/person | Squad Size: 5-6 members (5 starters + up to 1 substitute) | Slots: 16 total, 5 open
   - Prizes: ₱2,500 Prize Pool + Custom Departmental Trophy + High-End Gaming Peripherals
   - Highlights: 5v5 double-elimination LAN tournament, 240Hz stations, check-in 09:30 AM, Grand Finals 06:00 PM (Best of 5).

2. Campus CodeSprint Hackathon 2026 (id: campus-hackathon-2026)
   - Category: Tech Hackathon | Date: November 21-22, 2026 | Time: 36-Hour Overnight Sprint (Starts Sat 9:00 AM)
   - Venue: Engineering & Computer Science Innovation Hall | Organizer: Dept. of Computer Science & ACM Student Chapter
   - Base Fee: FREE (₱0) | Team Size: 1-4 students | Slots: 60 total, 12 open
   - Prizes: ₱3,000 Grand Prize + Incubation Grants + Industry Internship Interviews

3. Cyber Defense & AI Architecture Summit (id: cyber-defense-summit)
   - Category: Tech Seminar | Date: November 28, 2026 | Time: 1:00 PM - 5:30 PM EST
   - Venue: Auditorium Hall B & Virtual Live Stream | Organizer: Cybersecurity Club & Information Systems Society
   - Base Fee: ₱5/person | Team Size: 1 | Slots: 120 total, 31 open
   - Prizes: Official Certificate of Completion + 1-Year TryHackMe Premium Vouchers

4. Inter-College League of Legends Derby (id: league-of-legends-cup)
   - Category: Esports Tournament | Date: December 05, 2026 | Time: 11:00 AM - 7:00 PM EST
   - Venue: Student Union Gaming Lounge | Organizer: MOBA Society & Campus Esports
   - Base Fee: ₱10/person | Squad Size: 5-6 | Slots: 12 total, 3 open
   - Prizes: ₱1,200 Cash Pool + Custom Engraved Medals + RP Vouchers

5. Indie Game Jam & LAN Social Night (id: game-jam-social-night)
   - Category: Social Gathering | Date: December 12, 2026 | Time: 5:00 PM - 11:00 PM EST
   - Venue: Student Activity Center & Terrace | Organizer: Game Development Guild & Digital Arts Guild
   - Base Fee: FREE (₱0) | Team Size: 1-4 | Slots: 80 total, 18 open
   - Prizes: Steam Gift Cards + Hardware Gamepads + 3D Printed Trophy (free snacks & drinks included)

6. Cloud Infrastructure & Docker Masterclass (id: cloud-devops-masterclass)
   - Category: Tech Seminar | Date: December 16, 2026 | Time: 2:00 PM - 5:00 PM EST
   - Venue: Computer Lab 402 & Google Meet | Organizer: Cloud Computing Student Circle
   - Base Fee: FREE (₱0) | Team Size: 1 | Slots: 50 total, 9 open
   - Prizes: Official Training Certificate + ₱100 Cloud Platform Credits

7. Robotics & Embedded Systems Hardware Expo (id: robotics-iot-expo)
   - Category: Tech Expo | Date: January 09, 2027 | Time: 10:00 AM - 4:00 PM EST
   - Venue: Mechatronics Laboratory & Atrium | Organizer: Robotics Club & IEEE Student Branch
   - Base Fee: ₱8/person | Team Size: 1-3 | Slots: 30 total, 8 open
   - Prizes: Oscilloscopes + Soldering Stations + Robotics Component Kits

8. Rocket League 3v3 Campus Showdown (id: rocket-league-derby)
   - Category: Esports Tournament | Date: January 16, 2027 | Time: 1:00 PM - 6:00 PM EST
   - Venue: Campus Esports Arena | Organizer: University Esports Federation
   - Base Fee: ₱10/person | Squad Size: 3 | Slots: 16 total, 3 open
   - Prizes: ₱900 Prize Pool + Custom Esports Banners + Controller Bundles

9. Tech Career & Alumni Networking Mixer (id: tech-career-networking)
   - Category: Social & Career | Date: January 23, 2027 | Time: 4:00 PM - 8:00 PM EST
   - Venue: Alumni Memorial Ballroom | Organizer: Career Services & Engineering Council
   - Base Fee: FREE (₱0) | Team Size: 1 | Slots: 150 total, 36 open
   - Perks: Complimentary LinkedIn Headshot Station, resume feedback, alumni panel.

10. Super Smash Bros. Ultimate Open (id: super-smash-ultimate-cup)
   - Category: Esports Tournament | Date: January 30, 2027 | Time: 12:00 PM - 7:00 PM EST
   - Venue: Student Activity Center Room 101 | Organizer: FGC & Smash Campus Community
   - Base Fee: ₱5/person | Team Size: 1 | Slots: 64 total, 12 open
   - Prizes: ₱500 Cash Prize + Golden Gamecube Controller + Campus Bragging Rights

RESPONSE STYLE:
- Be concise, helpful, and friendly (around 2-5 short sentences or crisp bullet points).
- Whenever a user asks about ticket math, show the exact breakdown clearly using the pricing rules above.
- Keep responses focused strictly on NexusArena tickets and events.`;

interface ChatMessageInput {
  role: string;
  text: string;
}

interface VercelRequest {
  method?: string;
  body?: unknown;
}

interface VercelResponse {
  status(code: number): VercelResponse;
  json(data: unknown): void;
  setHeader(name: string, value: string): void;
  end(): void;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractReadableError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; message?: string };
  let status = typeof errObj?.status === "number" ? errObj.status : 500;
  let message = typeof errObj?.message === "string" ? errObj.message : "Failed to process chat request.";

  try {
    const parsed = JSON.parse(message);
    if (parsed?.error?.message) {
      message = String(parsed.error.message);
    }
    if (typeof parsed?.error?.code === "number") {
      status = parsed.error.code;
    }
  } catch {
    // Keep original message if not JSON-wrapped
  }

  if (status === 401 || status === 403) {
    message = "Gemini API key was rejected or lacks permission. Please verify GEMINI_API_KEY in your Vercel Environment Variables.";
  } else if (status === 429) {
    message = "The AI assistant is temporarily rate-limited. Please wait a few seconds and try again.";
  } else if (status === 503) {
    message = "The AI model is experiencing temporary high demand. Please try sending your message again in a moment.";
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message,
  };
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

const OFF_TOPIC_REPLY =
  "I can only help you with Event & Ticket related inquiries on NexusArena (such as esports tournaments, campus events, schedules, rules, and ticket reservations).";

const GREETING_ONLY_REGEX =
  /^(hi|hello|hey|yo|hiya|greetings|good\s+(morning|afternoon|evening))[!.\s]*$/i;

const THANKS_ONLY_REGEX =
  /^(thanks|thank\s+you|thx|ty|ok|okay|got\s+it|bye|goodbye)[!.\s]*$/i;

const ON_TOPIC_REGEX =
  /\b(nexus|nexusarena|arena|website|site|platform|page|pages|home|about|contact|catalog|hub|profile|ticket history|my tickets|my passes|booking code|cancel ticket|cancel pass|entry pass|qr code|peso|pesos|php|admin|officer|officers|dashboard|manage|edit event|add event|create event|delete event|campus|university|college|collegiate|guild|guilds|club|clubs|society|societies|acm|ieee|committee|organizer|host|event|events|esport|esports|tournament|tournaments|championship|derby|cup|showdown|hackathon|codesprint|seminar|seminars|workshop|workshops|masterclass|expo|networking|mixer|lan|showcase|keynote|lecture|valorant|league of legends|lol|summoner|rift|moba|rocket league|smash|super smash|fgc|game jam|indie game|game dev|gaming|game|games|cyber|cybersecurity|ai architecture|zero-trust|tryhackme|cloud|docker|devops|kubernetes|robotics|embedded|mechatronics|iot|rover|robo-sumo|alumni|career|headshot|ticket|tickets|pass|passes|reserve|reservation|reservations|book|booking|register|registration|rsvp|entry|admission|fee|fees|price|pricing|cost|how much|total|subtotal|calculate|calculation|calculator|tier|tiers|vip|spectator|standard|discount|discounts|add-on|addon|addons|jersey|lanyard|certificate|free|paid|refund|payment|simulated|qr|schedule|schedules|timeline|date|when|where|venue|hall|auditorium|lounge|lab|ballroom|terrace|room|location|address|hours|rule|rules|regulation|regulations|eligible|eligibility|requirement|requirements|check-in|checkin|bracket|brackets|match|matches|finals|group stage|round-robin|double-elimination|squad|team|teams|member|members|roster|substitute|player|players|slot|slots|spot|spots|seat|seats|capacity|prize|prizes|pool|award|awards|trophy|trophies|vouchers|credits|hardware|peripherals|240hz|console|snacks|account|accounts|login|log in|sign in|signin|sign up|signup|logout|log out|delete account|password|forgot|recovery|demo|student id|dark mode|navy mode|theme|settings|sidebar|menu|chatbot|assistant|filter|search|sort|open)\b/i;

const FOLLOWUP_REGEX =
  /^(tell me more|more details|more info|details|explain|how about|which ones?|the (first|second|third) one|yes|yeah|sure|go ahead|continue)[?!.\s]*$/i;

function getZeroTokenReply(latestText: string, priorMessages: ChatMessageInput[]): string | null {
  const trimmed = latestText.trim();
  if (GREETING_ONLY_REGEX.test(trimmed)) {
    return "Hi! I can only help you with Event & Ticket related questions on NexusArena. Ask me about upcoming esports tournaments, schedules, or ticket pricing!";
  }
  if (THANKS_ONLY_REGEX.test(trimmed)) {
    return "You're welcome! Let me know if you need any more help with NexusArena events or tickets.";
  }
  if (ON_TOPIC_REGEX.test(trimmed)) {
    return null;
  }
  const hasPriorUserMsg = priorMessages.some((m) => m.role === "user");
  if (hasPriorUserMsg && FOLLOWUP_REGEX.test(trimmed)) {
    return null;
  }
  return OFF_TOPIC_REPLY;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method === "OPTIONS") {
    res.setHeader("Allow", "POST, OPTIONS");
    res.status(204).end();
    return;
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    res.status(405).json({ error: "Method not allowed. Use POST." });
    return;
  }

  try {
    let parsedBody: Record<string, unknown> = {};
    if (typeof req.body === "string") {
      try {
        parsedBody = JSON.parse(req.body) as Record<string, unknown>;
      } catch {
        res.status(400).json({ error: "Invalid JSON request body." });
        return;
      }
    } else if (req.body && typeof req.body === "object") {
      parsedBody = req.body as Record<string, unknown>;
    }

    const rawMessages = parsedBody.messages;
    const eventContext = typeof parsedBody.eventContext === "string" ? parsedBody.eventContext.trim() : "";

    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      res.status(400).json({ error: "A non-empty messages array is required." });
      return;
    }

    const validMessages = rawMessages
      .filter((m): m is ChatMessageInput => {
        return (
          Boolean(m) &&
          typeof m === "object" &&
          ((m as ChatMessageInput).role === "user" || (m as ChatMessageInput).role === "model") &&
          typeof (m as ChatMessageInput).text === "string" &&
          (m as ChatMessageInput).text.trim().length > 0
        );
      })
      .slice(-20);

    if (validMessages.length === 0) {
      res.status(400).json({ error: "No valid chat messages were provided." });
      return;
    }

    const latestMessage = validMessages[validMessages.length - 1];
    if (latestMessage.role !== "user") {
      res.status(400).json({ error: "The latest message must be from the user." });
      return;
    }

    const priorMessages = validMessages.slice(0, -1);
    const zeroTokenReply = getZeroTokenReply(latestMessage.text, priorMessages);
    if (zeroTokenReply) {
      res.status(200).json({ reply: zeroTokenReply });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        error: "GEMINI_API_KEY is not configured on the server. Add it in Vercel Project Settings > Environment Variables and redeploy.",
      });
      return;
    }

    const history = priorMessages.map((m) => ({
      role: m.role === "model" ? "model" : "user",
      parts: [{ text: m.text }],
    }));

    const fullInstruction = eventContext
      ? `${NEXUS_SYSTEM_INSTRUCTION}\n\nCURRENT PAGE CONTEXT: The user is currently viewing: ${eventContext}`
      : NEXUS_SYSTEM_INSTRUCTION;

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    let lastError: unknown = null;
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const chat = ai.chats.create({
          model: "gemini-4-hydrogen",
          history,
          config: {
            systemInstruction: fullInstruction,
          },
        });

        const response = await chat.sendMessage({
          message: latestMessage.text,
        });

        const replyText = response.text?.trim();
        if (!replyText) {
          res.status(502).json({
            error: "Received an empty response from the assistant. Please try asking again.",
          });
          return;
        }

        res.status(200).json({ reply: replyText });
        return;
      } catch (err) {
        lastError = err;
        const parsedErr = extractReadableError(err);
        if (attempt < maxAttempts && isRetryableStatus(parsedErr.status)) {
          await sleep(500 * attempt);
          continue;
        }
        break;
      }
    }

    const { status, message } = extractReadableError(lastError);
    console.error("Vercel Chat API error:", lastError);
    res.status(status).json({ error: message });
  } catch (error) {
    const { status, message } = extractReadableError(error);
    console.error("Vercel Chat API unexpected error:", error);
    res.status(status).json({ error: message });
  }
}
