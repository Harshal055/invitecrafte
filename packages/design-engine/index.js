/**
 * InviteCraft Shared Design Document Engine
 *
 * Both PC Web and Mobile render from this identical JSON document schema so
 * creators can start on mobile and finish on PC, and AI edits mutate structured
 * fields cleanly without regenerating raster images.
 */

export const CANVAS_PRESETS = {
  portrait: { width: 1080, height: 1920, aspectRatio: "9 / 16" },
  card: { width: 1080, height: 1512, aspectRatio: "5 / 7" },
};

export const REVEAL_STYLES = [
  {
    id: "envelope",
    name: "Royal Wax-Seal Envelope",
    description: "Sealed luxury envelope addressed to the guest that unfolds smoothly on tap.",
  },
  {
    id: "curtain",
    name: "Velvet Curtain Reveal",
    description: "Gold-trimmed royal curtains sweep apart to reveal the guest's name and card.",
  },
  {
    id: "bloom",
    name: "Gold Shimmer Bloom",
    description: "Glowing monogram crest expands with floating sparkles into the invitation.",
  },
];

export const MUSIC_STYLES = [
  { id: "royal-chimes", name: "Royal Temple Chimes", description: "Warm pentatonic golden bells" },
  { id: "soft-harp", name: "Soft Acoustic Harp", description: "Gentle romantic arpeggio" },
  { id: "celebration", name: "Festive Shimmer", description: "Bright celebratory melody" },
  { id: "none", name: "Silent", description: "No background audio" },
];

export const PHOTO_SHAPES = [
  { id: "arch", name: "Royal Arch" },
  { id: "circle", name: "Portrait Circle" },
  { id: "rounded", name: "Classic Frame" },
];

export const GUEST_GROUPS = [
  { id: "vip", label: "VIP" },
  { id: "family", label: "Family" },
  { id: "friends", label: "Friends" },
  { id: "general", label: "General" },
];

export const SCHEDULE_AUDIENCES = [
  { id: "all", label: "Everyone" },
  { id: "family", label: "Family & VIP Only" },
  { id: "vip", label: "VIP / Private Party Only" },
];

export function canGuestSeeSubEvent(guestGroup = "general", eventAudience = "all") {
  if (!eventAudience || eventAudience === "all") return true;
  if (guestGroup === "vip") return true;
  if (eventAudience === "family") return guestGroup === "family";
  return false;
}

export const DESIGN_THEMES = {
  "royal-gold": {
    id: "royal-gold",
    name: "Royal Cream & Gold",
    background: "#FBF7EF",
    surfaceAccent: "#F4EBD7",
    primaryColor: "#4C1D95",
    accentColor: "#B58B45",
    textColor: "#2C2233",
    mutedColor: "#6F6276",
    borderStyle: "ornate",
  },
  "midnight-violet": {
    id: "midnight-violet",
    name: "Midnight Violet",
    background: "#1E1136",
    surfaceAccent: "#2C1B4E",
    primaryColor: "#F5D08A",
    accentColor: "#D4AF6A",
    textColor: "#FAF8F5",
    mutedColor: "#C8BEDB",
    borderStyle: "double",
  },
  "blush-floral": {
    id: "blush-floral",
    name: "Blush Rose & Ivory",
    background: "#FDF6F5",
    surfaceAccent: "#F7E5E2",
    primaryColor: "#8C3B4A",
    accentColor: "#C6A15B",
    textColor: "#332227",
    mutedColor: "#785D63",
    borderStyle: "floral",
  },
  "emerald-heritage": {
    id: "emerald-heritage",
    name: "Emerald Heritage",
    background: "#0F2F28",
    surfaceAccent: "#184239",
    primaryColor: "#E8C988",
    accentColor: "#C6A15B",
    textColor: "#F6F4EE",
    mutedColor: "#B5CCC4",
    borderStyle: "ornate",
  },
  "minimal-ivory": {
    id: "minimal-ivory",
    name: "Minimal Ivory",
    background: "#FAF8F5",
    surfaceAccent: "#EFECE6",
    primaryColor: "#1E1B2E",
    accentColor: "#A6823F",
    textColor: "#1E1B2E",
    mutedColor: "#645E78",
    borderStyle: "minimal",
  },
};

export const FONT_PAIRINGS = [
  { id: "cormorant", name: "Cormorant Garamond", family: "'Cormorant Garamond', Georgia, serif", style: "Royal Serif" },
  { id: "playfair", name: "Playfair Display", family: "'Playfair Display', Georgia, serif", style: "Editorial Serif" },
  { id: "jakarta", name: "Plus Jakarta Sans", family: "'Plus Jakarta Sans', system-ui, sans-serif", style: "Modern Clean" },
];

export const STARTER_TEMPLATES = [
  {
    id: "tpl-royal-wedding",
    title: "Royal Heritage Wedding",
    category: "wedding",
    tier: "free",
    badge: "Most Popular",
    description: "Warm cream and champagne gold framing with classic royal Indian wedding typography.",
    designData: {
      version: 1,
      themeId: "royal-gold",
      fontId: "cormorant",
      revealStyle: "envelope",
      canvas: { width: 1080, height: 1512 },
      ornament: "mandala",
      fields: {
        eyebrow: "TOGETHER WITH THEIR FAMILIES",
        greeting: "Dear {{guest_name}},",
        headline: "Rahul & Priya",
        subtitle: "Request the honour of your presence at their wedding celebration",
        dateLabel: "15 February 2027",
        timeLabel: "7:00 PM onwards",
        venueName: "The Royal Palace Gardens",
        venueAddress: "Koregaon Park, Pune, Maharashtra",
        footerNote: "Dinner & Sangeet to follow • Traditional Attire",
        hostContact: "+91 98200 12345",
      },
      schedule: [
        { name: "Mehendi & High Tea", time: "14 Feb · 4:00 PM", location: "Courtyard Lawn", audience: "family" },
        { name: "Wedding Ceremony", time: "15 Feb · 7:00 PM", location: "Grand Mandap Hall", audience: "all" },
        { name: "Royal Reception", time: "15 Feb · 9:00 PM", location: "Crystal Ballroom", audience: "all" },
        { name: "Private VIP After-Party", time: "15 Feb · 11:30 PM", location: "Skyline Rooftop Lounge", audience: "vip" },
      ],
    },
  },
  {
    id: "tpl-midnight-sangeet",
    title: "Starlight Sangeet & Reception",
    category: "reception",
    tier: "premium",
    badge: "AI Favorite",
    description: "Deep midnight violet backdrop illuminated with antique gold borders for evening galas.",
    designData: {
      version: 1,
      themeId: "midnight-violet",
      fontId: "playfair",
      revealStyle: "curtain",
      canvas: { width: 1080, height: 1512 },
      ornament: "stars",
      fields: {
        eyebrow: "AN EVENING OF MUSIC & CELEBRATION",
        greeting: "Dear {{guest_name}},",
        headline: "Aarav & Meera",
        subtitle: "Invite you to an unforgettable reception under the stars",
        dateLabel: "22 November 2027",
        timeLabel: "8:00 PM onwards",
        venueName: "Taj West End Ballroom",
        venueAddress: "Race Course Road, Bengaluru",
        footerNote: "Cocktails, live percussion & gala dinner",
        hostContact: "+91 98450 67890",
      },
      schedule: [
        { name: "Welcome Cocktails", time: "8:00 PM", location: "Poolside Terrace" },
        { name: "Grand Couple Entry", time: "9:00 PM", location: "Main Ballroom" },
        { name: "Gala Dinner & Dance", time: "9:30 PM", location: "Grand Lawn" },
      ],
    },
  },
  {
    id: "tpl-blush-engagement",
    title: "Blush Botanical Ring Ceremony",
    category: "engagement",
    tier: "free",
    badge: "New",
    description: "Soft rose petals and timeless serif lettering crafted for intimate engagement celebrations.",
    designData: {
      version: 1,
      themeId: "blush-floral",
      fontId: "cormorant",
      revealStyle: "bloom",
      canvas: { width: 1080, height: 1512 },
      ornament: "floral",
      fields: {
        eyebrow: "CELEBRATING LOVE & NEW BEGINNINGS",
        greeting: "Dear {{guest_name}},",
        headline: "Kabir & Ananya",
        subtitle: "Joyfully invite you to celebrate their engagement ceremony",
        dateLabel: "08 March 2027",
        timeLabel: "6:30 PM",
        venueName: "The Glasshouse Conservatory",
        venueAddress: "Bandra West, Mumbai",
        footerNote: "Your presence is the greatest blessing",
        hostContact: "+91 98111 45678",
      },
      schedule: [
        { name: "Ring Exchange", time: "7:00 PM", location: "Conservatory Pavilion" },
        { name: "Celebratory Dinner", time: "8:15 PM", location: "Garden Terrace" },
      ],
    },
  },
  {
    id: "tpl-emerald-nikah",
    title: "Emerald Heritage Celebration",
    category: "wedding",
    tier: "premium",
    badge: "Luxury",
    description: "Regal emerald green paired with luminous champagne gold detailing.",
    designData: {
      version: 1,
      themeId: "emerald-heritage",
      fontId: "playfair",
      revealStyle: "curtain",
      canvas: { width: 1080, height: 1512 },
      ornament: "arch",
      fields: {
        eyebrow: "WITH BLESSINGS & JOY",
        greeting: "Dear {{guest_name}},",
        headline: "Zain & Sana",
        subtitle: "Cordially invite you to grace their wedding ceremony with your presence",
        dateLabel: "19 April 2027",
        timeLabel: "7:30 PM",
        venueName: "Falaknuma Heritage Court",
        venueAddress: "Hyderabad, Telangana",
        footerNote: "Valet parking available at North Gate",
        hostContact: "+91 97000 33221",
      },
      schedule: [
        { name: "Ceremony", time: "7:30 PM", location: "Heritage Hall" },
        { name: "Dawat-e-Walima", time: "9:00 PM", location: "Courtyard" },
      ],
    },
  },
  {
    id: "tpl-golden-birthday",
    title: "Golden Milestone Soirée",
    category: "birthday",
    tier: "free",
    badge: "Trending",
    description: "Minimalist ivory and gold aesthetic tailored for milestone birthdays and private dinners.",
    designData: {
      version: 1,
      themeId: "minimal-ivory",
      fontId: "jakarta",
      revealStyle: "bloom",
      canvas: { width: 1080, height: 1512 },
      ornament: "minimal",
      fields: {
        eyebrow: "YOU'RE INVITED TO CELEBRATE",
        greeting: "Hey {{guest_name}},",
        headline: "Riya Turns 25!",
        subtitle: "Join us for an evening of great food, music, and unforgettable memories",
        dateLabel: "12 June 2027",
        timeLabel: "7:30 PM",
        venueName: "Olive Bar & Kitchen",
        venueAddress: "Mehrauli, New Delhi",
        footerNote: "Dress code: Chic Summer Gold",
        hostContact: "+91 98102 99887",
      },
      schedule: [
        { name: "Sundowner Drinks", time: "7:30 PM", location: "Rooftop Lounge" },
        { name: "Cake & Toast", time: "9:00 PM", location: "Courtyard Banyan" },
      ],
    },
  },
  {
    id: "tpl-warm-housewarming",
    title: "Griha Pravesh & Warm Welcome",
    category: "housewarming",
    tier: "free",
    badge: "Classic",
    description: "Warm ivory tones with traditional accents for celebrating a new home.",
    designData: {
      version: 1,
      themeId: "royal-gold",
      fontId: "cormorant",
      revealStyle: "envelope",
      canvas: { width: 1080, height: 1512 },
      ornament: "floral",
      fields: {
        eyebrow: "NEW HOME, NEW MEMORIES",
        greeting: "Dear {{guest_name}},",
        headline: "The Sharma Family",
        subtitle: "Warmly invites you to our Griha Pravesh puja and lunch",
        dateLabel: "03 May 2027",
        timeLabel: "10:30 AM",
        venueName: "Villa 14, Palm Meadows",
        venueAddress: "Whitefield, Bengaluru",
        footerNote: "Puja at 10:30 AM followed by traditional lunch",
        hostContact: "+91 99001 55443",
      },
      schedule: [
        { name: "Griha Pravesh Puja", time: "10:30 AM", location: "Main Residence" },
        { name: "Festive Lunch", time: "12:30 PM", location: "Garden Veranda" },
      ],
    },
  },
];

export function interpolateText(text, variables = {}) {
  if (!text || typeof text !== "string") return "";
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key) => {
    return variables[key] !== undefined && variables[key] !== ""
      ? String(variables[key])
      : "Honored Guest";
  });
}

export function extractMonogram(headline = "I C") {
  const words = String(headline)
    .replace(/[^A-Za-z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0].toUpperCase()} & ${words[words.length - 1][0].toUpperCase()}`;
  }
  return (words[0] || "IC").slice(0, 2).toUpperCase();
}

export function applyAiDesignInstruction(designData, prompt = "") {
  const next = JSON.parse(JSON.stringify(designData));
  const p = prompt.toLowerCase();

  if (p.includes("dark") || p.includes("midnight") || p.includes("blue") || p.includes("violet") || p.includes("night")) {
    next.themeId = "midnight-violet";
  } else if (p.includes("blush") || p.includes("pink") || p.includes("rose") || p.includes("floral")) {
    next.themeId = "blush-floral";
    next.ornament = "floral";
  } else if (p.includes("emerald") || p.includes("green")) {
    next.themeId = "emerald-heritage";
    next.ornament = "arch";
  } else if (p.includes("minimal") || p.includes("clean") || p.includes("modern")) {
    next.themeId = "minimal-ivory";
    next.fontId = "jakarta";
    next.ornament = "minimal";
  } else if (p.includes("royal") || p.includes("gold") || p.includes("cream") || p.includes("traditional")) {
    next.themeId = "royal-gold";
    next.fontId = "cormorant";
    next.ornament = "mandala";
  }

  if (p.includes("curtain")) next.revealStyle = "curtain";
  if (p.includes("envelope") || p.includes("wax")) next.revealStyle = "envelope";
  if (p.includes("bloom") || p.includes("sparkle")) next.revealStyle = "bloom";

  if (p.includes("harp")) next.musicStyle = "soft-harp";
  else if (p.includes("chime") || p.includes("temple")) next.musicStyle = "royal-chimes";
  else if (p.includes("festive") || p.includes("shimmer")) next.musicStyle = "celebration";
  else if (p.includes("silent") || p.includes("mute") || p.includes("no music")) next.musicStyle = "none";

  if (p.includes("serif") || p.includes("elegant")) {
    next.fontId = "cormorant";
  }
  if (p.includes("editorial") || p.includes("playfair")) {
    next.fontId = "playfair";
  }

  // Extract "NameA & NameB" or "for NameA and NameB" when specified in prompt
  const coupleMatch = String(prompt).match(
    /\b(?:for\s+)?([A-Z][a-z]{1,18})\s*(?:&|and|weds)\s*([A-Z][a-z]{1,18})\b/
  );
  if (coupleMatch) {
    next.fields.headline = `${coupleMatch[1]} & ${coupleMatch[2]}`;
  }

  if (p.includes("marathi")) {
    next.fields.eyebrow = "सस्नेह निमंत्रण";
    next.fields.greeting = "सस्नेह नमस्कार {{guest_name}},";
    next.fields.subtitle = "आमच्या शुभमंगल सोहळ्यास आपली स्नेहपूर्ण उपस्थिती प्रार्थनीय आहे";
  } else if (p.includes("hindi")) {
    next.fields.eyebrow = "शुभ विवाह निमंत्रण";
    next.fields.greeting = "प्रिय {{guest_name}},";
    next.fields.subtitle = "हमारे शुभ विवाह समारोह में आपकी स्नेहमयी उपस्थिति सादर प्रार्थनीय है";
  } else if (p.includes("gujarati")) {
    next.fields.eyebrow = "સ્નેહભર્યું આમંત્રણ";
    next.fields.greeting = "પ્રિય {{guest_name}},";
    next.fields.subtitle = "અમારા શુભ લગ્ન પ્રસંગે આપની સ્નેહભરી ઉપસ્થિતિ પ્રાર્થનીય છે";
  } else if (p.includes("tamil")) {
    next.fields.eyebrow = "அன்பான அழைப்பு";
    next.fields.greeting = "அன்புள்ள {{guest_name}},";
    next.fields.subtitle = "எங்கள் திருமண விழாவில் கலந்து கொண்டு சிறப்பிக்குமாறு அன்புடன் அழைக்கிறோம்";
  }

  return next;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/**
 * Turns the free-text date and time printed on the card ("15 February 2027",
 * "7:00 PM onwards") into an ISO timestamp in IST, so the countdown and calendar
 * link always match the card. Returns null when the date can't be understood.
 */
export function parseEventDate(dateLabel = "", timeLabel = "") {
  const text = String(dateLabel).toLowerCase();
  const dayFirst = text.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})\.?,?\s+(\d{4})\b/);
  const monthFirst = text.match(/\b([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/);
  const parts = dayFirst
    ? { day: dayFirst[1], month: dayFirst[2], year: dayFirst[3] }
    : monthFirst
    ? { day: monthFirst[2], month: monthFirst[1], year: monthFirst[3] }
    : null;
  if (!parts) return null;

  const month = MONTHS.indexOf(parts.month.slice(0, 3)) + 1;
  const day = Number(parts.day);
  const year = Number(parts.year);
  if (!month || day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate()) return null;

  let hours = 19;
  let minutes = 0;
  const time = String(timeLabel).match(/(\d{1,2})(?:[:.](\d{2}))?\s*([ap])\.?m/i);
  if (time && Number(time[1]) >= 1 && Number(time[1]) <= 12 && Number(time[2] || 0) < 60) {
    hours = (Number(time[1]) % 12) + (time[3].toLowerCase() === "p" ? 12 : 0);
    minutes = Number(time[2] || 0);
  }

  const pad = (n) => String(n).padStart(2, "0");
  return `${year}-${pad(month)}-${pad(day)}T${pad(hours)}:${pad(minutes)}:00+05:30`;
}

export function buildWhatsAppShareUrl({ guestName, hostTitle, inviteUrl, phone = "" }) {
  const message = [
    `Dear ${guestName},`,
    "",
    `${hostTitle} warmly invites you to celebrate with us!`,
    "Open your personal animated invitation & RSVP here:",
    inviteUrl,
    "",
    "We would love to celebrate with you.",
  ].join("\n");

  // wa.me needs a country code; treat bare 10-digit numbers as Indian mobiles
  const digits = String(phone).replace(/[^\d]/g, "").replace(/^0+/, "");
  const cleanPhone = digits.length === 10 ? `91${digits}` : digits;
  const base = cleanPhone ? `https://wa.me/${cleanPhone}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function buildGoogleCalendarUrl({ title, startIso, details = "", location = "" }) {
  const start = new Date(startIso || "2027-02-15T19:00:00+05:30");
  const end = new Date(start.getTime() + 4 * 60 * 60 * 1000);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title || "InviteCraft Celebration",
    dates: `${fmt(start)}/${fmt(end)}`,
    details,
    location,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
