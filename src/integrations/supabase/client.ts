// Client-side implementation with local persistence to power auth, CMS, and data
// while migrating to the custom backend.

interface MockUser {
  id: string;
  email: string;
  user_metadata: {
    full_name?: string;
    [key: string]: any;
  };
  app_metadata: Record<string, any>;
  aud: string;
  created_at: string;
}

interface MockSession {
  access_token: string;
  token_type: string;
  expires_in: number;
  expires_at: number;
  user: MockUser;
}

type AuthCallback = (event: string, session: MockSession | null) => void;

const AUTH_STORAGE_KEY = "tr_mock_auth_session";
const DATA_STORAGE_KEY = "tr_mock_db_data";

// Pre-seeded categories with hierarchical subcategories
const DEFAULT_CATEGORIES = [
  // Top-Level Categories
  { id: "fc506fa0-9c01-4e75-9c92-2f4286d820a5", name: "Aviation", slug: "aviation", description: "Aviation industry news, aircraft technology, and commercial analysis", parent_id: null, created_at: "2026-03-28T16:20:16.306Z" },
  { id: "96bc2b5b-0a69-4e31-9313-936de72007f6", name: "Airlines", slug: "airlines", description: "Global airline fleet updates, route developments, and carrier insights", parent_id: null, created_at: "2026-03-28T16:20:16.306Z" },
  { id: "48e0d41d-45d9-497a-b531-e479c193bbbb", name: "Travel", slug: "travel", description: "Destination spotlights, luxury journeys, and smart travel tips", parent_id: null, created_at: "2026-03-28T16:20:16.306Z" },
  { id: "54219abd-a9aa-442e-95a4-98f5f891b27e", name: "Incidents & Accidents", slug: "incidents", description: "Aviation safety reports, official findings, and investigative deep dives", parent_id: null, created_at: "2026-03-28T16:20:16.306Z" },
  { id: "e21bc3b5-27b5-4c64-8fb9-585e4760e85b", name: "Live News", slug: "breaking-news", description: "Real-time aviation alerts and breaking travel headlines", parent_id: null, created_at: "2026-03-28T16:20:16.306Z" },
  { id: "c1111111-aaaa-4444-9999-000000000001", name: "Aircraft Sales", slug: "aircraft-sales", description: "Airliner orders, pre-owned business jets, and aircraft market transactions", parent_id: null, created_at: "2026-03-28T16:20:16.306Z" },
  { id: "c2222222-aaaa-4444-9999-000000000002", name: "Deals & Points", slug: "deals-points", description: "Flash airfare sales, loyalty award redemptions, and premium travel hacks", parent_id: null, created_at: "2026-03-28T16:20:16.306Z" },
  { id: "c3333333-aaaa-4444-9999-000000000003", name: "Reviews", slug: "reviews", description: "Flight reviews, airport lounges, luxury hotels, and rewards credit cards", parent_id: null, created_at: "2026-03-28T16:20:16.306Z" },

  // Aviation Subcategories
  { id: "sub-av-1", name: "Commercial Aviation", slug: "commercial-aviation", description: "Airline operations, routes, fleet developments, and network strategy", parent_id: "fc506fa0-9c01-4e75-9c92-2f4286d820a5", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-av-2", name: "Business Aviation", slug: "business-aviation", description: "Corporate aircraft, private charter services, and executive travel", parent_id: "fc506fa0-9c01-4e75-9c92-2f4286d820a5", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-av-3", name: "Cargo & Freight", slug: "cargo-freight", description: "Global air cargo logistics, freight hubs, and dedicated freighters", parent_id: "fc506fa0-9c01-4e75-9c92-2f4286d820a5", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-av-4", name: "Military & Defense", slug: "military-defense", description: "Air defense technology, tactical transports, and aerospace innovation", parent_id: "fc506fa0-9c01-4e75-9c92-2f4286d820a5", created_at: "2026-03-28T16:20:16.306Z" },

  // Airlines Subcategories
  { id: "sub-al-1", name: "Global Carriers", slug: "global-carriers", description: "International flag carriers, long-haul networks, and mega-hubs", parent_id: "96bc2b5b-0a69-4e31-9313-936de72007f6", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-al-2", name: "Low-Cost Carriers", slug: "low-cost-carriers", description: "Budget airlines, low-fare routes, and point-to-point networks", parent_id: "96bc2b5b-0a69-4e31-9313-936de72007f6", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-al-3", name: "Regional Airlines", slug: "regional-airlines", description: "Feeder networks, turboprops, and regional commuter developments", parent_id: "96bc2b5b-0a69-4e31-9313-936de72007f6", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-al-4", name: "Airline Alliances", slug: "airline-alliances", description: "Star Alliance, oneworld, SkyTeam partnerships, and joint ventures", parent_id: "96bc2b5b-0a69-4e31-9313-936de72007f6", created_at: "2026-03-28T16:20:16.306Z" },

  // Travel Subcategories
  { id: "sub-tr-1", name: "Destinations", slug: "destinations", description: "Curated destination spotlights, transit guides, and itinerary highlights", parent_id: "48e0d41d-45d9-497a-b531-e479c193bbbb", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-tr-2", name: "Travel Tips & Hacks", slug: "travel-tips-hacks", description: "Airport security tricks, packing essentials, and travel efficiency", parent_id: "48e0d41d-45d9-497a-b531-e479c193bbbb", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-tr-3", name: "Luxury Travel", slug: "luxury-travel", description: "Five-star resorts, private suites, and bespoke luxury travel experiences", parent_id: "48e0d41d-45d9-497a-b531-e479c193bbbb", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-tr-4", name: "Sustainable Travel", slug: "sustainable-travel", description: "Eco-friendly tourism, carbon offsets, and low-impact exploration", parent_id: "48e0d41d-45d9-497a-b531-e479c193bbbb", created_at: "2026-03-28T16:20:16.306Z" },

  // Incidents Subcategories
  { id: "sub-in-1", name: "Accident Reports", slug: "accident-reports", description: "Official safety board investigations and verified accident findings", parent_id: "54219abd-a9aa-442e-95a4-98f5f891b27e", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-in-2", name: "Safety Innovations", slug: "safety-innovations", description: "Next-gen avionics, runway warning systems, and flight safety gear", parent_id: "54219abd-a9aa-442e-95a4-98f5f891b27e", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-in-3", name: "Regulatory Updates", slug: "regulatory-updates", description: "FAA, EASA, ICAO safety directives and mandatory airworthiness rules", parent_id: "54219abd-a9aa-442e-95a4-98f5f891b27e", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-in-4", name: "Investigations", slug: "investigations", description: "In-depth investigative reports into aviation occurrences and hearings", parent_id: "54219abd-a9aa-442e-95a4-98f5f891b27e", created_at: "2026-03-28T16:20:16.306Z" },

  // Commercials - Aircraft Sales Subcategories
  { id: "sub-as-1", name: "Commercial Aircraft", slug: "commercial-aircraft", description: "Airliner transactions, commercial fleet purchases, and lease agreements", parent_id: "c1111111-aaaa-4444-9999-000000000001", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-as-2", name: "Private Jets", slug: "private-jets", description: "Pre-owned and factory-new business jets and executive turboprops", parent_id: "c1111111-aaaa-4444-9999-000000000001", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-as-3", name: "Helicopters", slug: "helicopters", description: "Civil rotorcraft, offshore transport helicopters, and utility aircraft", parent_id: "c1111111-aaaa-4444-9999-000000000001", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-as-4", name: "Parts & Leasing", slug: "parts-leasing", description: "Aircraft engine leasing, spare part inventory, and aircraft financing", parent_id: "c1111111-aaaa-4444-9999-000000000001", created_at: "2026-03-28T16:20:16.306Z" },

  // Commercials - Deals & Points Subcategories
  { id: "sub-dp-1", name: "Flight Deals", slug: "flight-deals", description: "Mistake fares, premium economy deals, and flash airfare promotions", parent_id: "c2222222-aaaa-4444-9999-000000000002", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-dp-2", name: "Hotel Offers", slug: "hotel-offers", description: "Luxury property promotions, weekend stay discounts, and suite upgrades", parent_id: "c2222222-aaaa-4444-9999-000000000002", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-dp-3", name: "Points & Miles", slug: "points-miles", description: "Frequent flyer programs, redemption sweet spots, and mileage transfers", parent_id: "c2222222-aaaa-4444-9999-000000000002", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-dp-4", name: "Travel Gear Deals", slug: "travel-gear-deals", description: "Discounts on noise-canceling headphones, carry-on bags, and travel gear", parent_id: "c2222222-aaaa-4444-9999-000000000002", created_at: "2026-03-28T16:20:16.306Z" },

  // Commercials - Reviews Subcategories
  { id: "sub-rv-1", name: "Flight Reviews", slug: "flight-reviews", description: "Firsthand cabin reviews across Economy, Premium, Business, and First", parent_id: "c3333333-aaaa-4444-9999-000000000003", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-rv-2", name: "Lounge Reviews", slug: "lounge-reviews", description: "Comprehensive airport lounge ratings, culinary reviews, and amenities", parent_id: "c3333333-aaaa-4444-9999-000000000003", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-rv-3", name: "Hotel & Resort Reviews", slug: "hotel-resort-reviews", description: "Unbiased reviews of top airport hotels and luxury resorts worldwide", parent_id: "c3333333-aaaa-4444-9999-000000000003", created_at: "2026-03-28T16:20:16.306Z" },
  { id: "sub-rv-4", name: "Credit Card Reviews", slug: "credit-card-reviews", description: "Travel credit card comparisons, lounge perks, and welcome bonuses", parent_id: "c3333333-aaaa-4444-9999-000000000003", created_at: "2026-03-28T16:20:16.306Z" }
];

// Pre-seeded articles from seed_data.sql
const DEFAULT_ARTICLES = [
  {
    id: "86dc38f7-0385-4412-9417-0037f15e5273",
    title: "Emirates Announces Record-Breaking $6.2 Billion Profit for 2026",
    slug: "emirates-record-profit-2026",
    excerpt: "The Dubai-based carrier has posted its highest-ever annual profit, driven by strong demand across all cabin classes.",
    content: "Emirates Group has announced a staggering $6.2 billion net profit for the fiscal year ending March 2026, marking the highest profit in the airline's 41-year history.\n\nThe record results were fueled by robust passenger demand, particularly in premium cabins, as well as the continued recovery of international travel post-pandemic.",
    image_url: "https://images.unsplash.com/photo-1436491865332-7a61a109db05?w=1200",
    category_id: "e21bc3b5-27b5-4c64-8fb9-585e4760e85b",
    author_id: "admin-user-id",
    author_name: "Sarah Mitchell",
    is_published: true,
    status: "published",
    published_at: "2026-03-29T00:39:22.216Z",
    created_at: "2026-03-29T02:39:22.216Z",
    updated_at: "2026-03-29T02:39:22.216Z",
    views: 3487
  },
  {
    id: "244f7247-f798-4f8d-8769-2b60428a5051",
    title: "Boeing 797 Officially Launched with 400 Orders",
    slug: "boeing-797-launch-orders",
    excerpt: "Boeing has officially launched its long-awaited mid-market aircraft with an impressive order book from major airlines worldwide.",
    content: "In a landmark announcement at the Paris Air Show, Boeing officially launched the 797 program with over 400 firm orders from 12 airlines across five continents.\n\nThe twin-aisle, twin-engine aircraft is designed to fill the gap between single-aisle narrowbodies and large widebodies.",
    image_url: "https://images.unsplash.com/photo-1559268950-2d7ceb2efa3a?w=1200",
    category_id: "e21bc3b5-27b5-4c64-8fb9-585e4760e85b",
    author_id: "admin-user-id",
    author_name: "James Robertson",
    is_published: true,
    status: "published",
    published_at: "2026-03-28T21:39:22.216Z",
    created_at: "2026-03-29T02:39:22.216Z",
    updated_at: "2026-03-29T02:39:22.216Z",
    views: 4168
  },
  {
    id: "2efc4f5a-bad9-4d25-8812-12b74d548954",
    title: "Airbus Delivers 800th A350 as Production Ramps Up",
    slug: "airbus-800th-a350-delivery",
    excerpt: "The European manufacturer reaches a major milestone as it accelerates production of its popular widebody aircraft.",
    content: "Airbus has delivered the 800th A350 to Singapore Airlines, marking a significant production milestone for the program that first entered service in January 2015.",
    image_url: "https://images.unsplash.com/photo-1474302770737-173ee21bab63?w=1200",
    category_id: "fc506fa0-9c01-4e75-9c92-2f4286d820a5",
    author_id: "admin-user-id",
    author_name: "David Chen",
    is_published: true,
    status: "published",
    published_at: "2026-03-28T02:39:22.216Z",
    created_at: "2026-03-29T02:39:22.216Z",
    updated_at: "2026-03-29T02:39:22.216Z",
    views: 1371
  },
  {
    id: "2d38a8e1-4761-4ee4-a5c8-6ca89b3cf08b",
    title: "Sustainable Aviation Fuel Production to Triple by 2027",
    slug: "saf-production-triple-2027",
    excerpt: "Major investment commitments from energy companies signal a turning point for green aviation fuel availability.",
    content: "The International Air Transport Association (IATA) has announced that sustainable aviation fuel (SAF) production is projected to triple by 2027, reaching 15 billion liters annually.",
    image_url: "https://images.unsplash.com/photo-1569154941061-e231b4725ef1?w=1200",
    category_id: "fc506fa0-9c01-4e75-9c92-2f4286d820a5",
    author_id: "admin-user-id",
    author_name: "Emma Richardson",
    is_published: true,
    status: "published",
    published_at: "2026-03-27T02:39:22.216Z",
    created_at: "2026-03-29T02:39:22.216Z",
    updated_at: "2026-03-29T02:39:22.216Z",
    views: 429
  },
  {
    id: "42c6b3de-98bb-4a8d-957d-db8b6a57c851",
    title: "Singapore Airlines Unveils Revolutionary New First Class Suite",
    slug: "singapore-airlines-new-first-class",
    excerpt: "The carrier sets a new standard in luxury air travel with fully enclosed suites featuring sliding doors and a double bed.",
    content: "Singapore Airlines has unveiled its next-generation First Class suite, setting a new benchmark for luxury air travel that the carrier promises will redefine the premium flying experience.",
    image_url: "https://images.unsplash.com/photo-1540339832862-474599807836?w=1200",
    category_id: "96bc2b5b-0a69-4e31-9313-936de72007f6",
    author_id: "admin-user-id",
    author_name: "Laura Kim",
    is_published: true,
    status: "published",
    published_at: "2026-03-28T18:39:22.216Z",
    created_at: "2026-03-29T02:39:22.216Z",
    updated_at: "2026-03-29T02:39:22.216Z",
    views: 7792
  },
  {
    id: "f73698fd-1f72-49b0-9c5b-cf115fed0da8",
    title: "Ryanair Orders 150 Boeing 737 MAX 10 Aircraft",
    slug: "ryanair-737-max-10-order",
    excerpt: "Europe's largest low-cost carrier places massive order to fuel continued expansion across the continent.",
    content: "Ryanair has placed a firm order for 150 Boeing 737 MAX 10 aircraft valued at over $22 billion at list prices, marking the largest single aircraft order in European aviation history.",
    image_url: "https://images.unsplash.com/photo-1529074042216-69de9b1b5cfa?w=1200",
    category_id: "96bc2b5b-0a69-4e31-9313-936de72007f6",
    author_id: "admin-user-id",
    author_name: "Mark Thompson",
    is_published: true,
    status: "published",
    published_at: "2026-03-27T20:39:22.216Z",
    created_at: "2026-03-29T02:39:22.216Z",
    updated_at: "2026-03-29T02:39:22.216Z",
    views: 1830
  },
  {
    id: "86a83d7d-eab8-464b-b7f4-e393731272df",
    title: "Japan Sees Record 40 Million Tourist Arrivals in First Quarter",
    slug: "japan-record-tourist-arrivals-2026",
    excerpt: "The country's tourism boom shows no signs of slowing as infrastructure investments pay off and the weak yen continues to attract visitors.",
    content: "Japan has welcomed a record 40 million international tourists in the first quarter of 2026, surpassing all expectations and cementing its position as Asia's most popular travel destination.",
    image_url: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200",
    category_id: "48e0d41d-45d9-497a-b531-e479c193bbbb",
    author_id: "admin-user-id",
    author_name: "Yuki Tanaka",
    is_published: true,
    status: "published",
    published_at: "2026-03-28T14:39:22.216Z",
    created_at: "2026-03-29T02:39:22.216Z",
    updated_at: "2026-03-29T02:39:22.216Z",
    views: 2731
  },
  {
    id: "1abb7404-3b95-490f-997e-ebe3f53e9904",
    title: "FAA Investigates Near-Miss at JFK After Runway Incursion",
    slug: "faa-jfk-runway-incursion-investigation",
    excerpt: "Two aircraft came within 300 feet of each other during a runway incursion at New York's busiest airport, prompting a full investigation.",
    content: "The Federal Aviation Administration has launched a full investigation into a runway incursion at John F. Kennedy International Airport that brought two aircraft within 300 feet of each other.",
    image_url: "https://images.unsplash.com/photo-1556388158-158ea5ccacbd?w=1200",
    category_id: "54219abd-a9aa-442e-95a4-98f5f891b27e",
    author_id: "admin-user-id",
    author_name: "Tom Bradley",
    is_published: true,
    status: "published",
    published_at: "2026-03-28T20:39:22.216Z",
    created_at: "2026-03-29T02:39:22.216Z",
    updated_at: "2026-03-29T02:39:22.216Z",
    views: 3490
  }
];

const DEFAULT_TOPICS = [
  {
    id: "t-1",
    title: "Boom Supersonic XB-1 Flight Test Milestones",
    description: "Analyze the latest supersonic test flights, aerodynamic data, and FAA certification pathway.",
    status: "available",
    category_id: "fc506fa0-9c01-4e75-9c92-2f4286d820a5",
    deadline_hours: 48,
    claimed_at: null,
    created_at: "2026-04-01T10:00:00.000Z"
  },
  {
    id: "t-2",
    title: "Middle East Airspace Routing & Fuel Economics",
    description: "Deep dive into rerouted flight corridors, increased block times, and airline profit margin implications.",
    status: "available",
    category_id: "e21bc3b5-27b5-4c64-8fb9-585e4760e85b",
    deadline_hours: 24,
    claimed_at: null,
    created_at: "2026-04-02T12:00:00.000Z"
  },
  {
    id: "t-3",
    title: "Next-Gen Premium Economy Passenger Yield Trends",
    description: "Review global carrier seating configuration choices and business traveler booking shifts.",
    status: "available",
    category_id: "96bc2b5b-0a69-4e31-9313-936de72007f6",
    deadline_hours: 72,
    claimed_at: null,
    created_at: "2026-04-03T15:00:00.000Z"
  }
];

function getStoredData(): Record<string, any[]> {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.categories) {
        const existingSlugs = new Set(parsed.categories.map((c: any) => c.slug));
        let changed = false;
        for (const defCat of DEFAULT_CATEGORIES) {
          const existing = parsed.categories.find((c: any) => c.slug === defCat.slug);
          if (!existing) {
            parsed.categories.push(defCat);
            changed = true;
          } else {
            if (defCat.parent_id !== undefined && existing.parent_id !== defCat.parent_id) {
              existing.parent_id = defCat.parent_id;
              changed = true;
            }
            if (defCat.description && !existing.description) {
              existing.description = defCat.description;
              changed = true;
            }
          }
        }
        if (changed) {
          saveStoredData(parsed);
        }
      }
      return parsed;
    }
  } catch (e) {
    console.error("Failed to parse mock DB data from localStorage", e);
  }

  const initialData: Record<string, any[]> = {
    categories: DEFAULT_CATEGORIES,
    articles: DEFAULT_ARTICLES,
    topics: DEFAULT_TOPICS,
    user_roles: [
      { id: "ur-1", user_id: "admin-user-id", role: "admin" },
      { id: "ur-2", user_id: "admin-user-id", role: "content_manager" },
      { id: "ur-3", user_id: "admin-user-id", role: "regional_editor" },
      { id: "ur-4", user_id: "admin-user-id", role: "author" },
      { id: "ur-5", user_id: "admin-user-id", role: "hr" }
    ],
    profiles: [
      {
        id: "p-1",
        user_id: "admin-user-id",
        display_name: "Admin User",
        avatar_url: null,
        missed_deadlines_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }
    ],
    role_requests: [],
    roles: [
      { id: "r-admin", name: "admin", description: "Full administrator privileges" },
      { id: "r-cm", name: "content_manager", description: "Manages topics, reviews and publishes content" },
      { id: "r-re", name: "regional_editor", description: "Reviews regional content submissions" },
      { id: "r-author", name: "author", description: "Claims topics and writes draft articles" },
      { id: "r-hr", name: "hr", description: "Manages job openings and candidate applications" }
    ],
    permissions: [],
    role_permissions: [],
    comments: [],
    analytics_events: []
  };

  try {
    localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(initialData));
  } catch (e) {
    console.error("Failed to initialize mock DB in localStorage", e);
  }
  return initialData;
}

function saveStoredData(data: Record<string, any[]>) {
  try {
    localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error("Failed to save mock DB data to localStorage", e);
  }
}

const authListeners: AuthCallback[] = [];

function notifyAuthChange(event: string, session: MockSession | null) {
  authListeners.forEach((cb) => {
    try {
      cb(event, session);
    } catch (e) {
      console.error("Auth listener error", e);
    }
  });
}

function getStoredSession(): MockSession | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error("Failed to load auth session", e);
  }
  return null;
}

function setStoredSession(session: MockSession | null) {
  try {
    if (session) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch (e) {
    console.error("Failed to write auth session", e);
  }
}

// Generate consistent or new ID
function generateId(prefix = "id") {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`;
}

// Query builder to handle chained Supabase queries
class MockQueryBuilder {
  private tableName: string;
  private filters: Array<(row: any) => boolean> = [];
  private sorts: Array<{ field: string; ascending: boolean }> = [];
  private countMode?: string;
  private headOnly = false;
  private limitCount?: number;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  select(_columns = "*", options?: { count?: string; head?: boolean }) {
    if (options?.count) this.countMode = options.count;
    if (options?.head) this.headOnly = options.head;
    return this;
  }

  eq(field: string, value: any) {
    this.filters.push((row) => row[field] === value);
    return this;
  }

  neq(field: string, value: any) {
    this.filters.push((row) => row[field] !== value);
    return this;
  }

  in(field: string, values: any[]) {
    this.filters.push((row) => Array.isArray(values) && values.includes(row[field]));
    return this;
  }

  or(filterStr: string) {
    // Basic support for or filters like: "title.ilike.%term%,excerpt.ilike.%term%"
    if (filterStr) {
      const parts = filterStr.split(",");
      this.filters.push((row) => {
        return parts.some((p) => {
          const [col, op, val] = p.split(".");
          if (op === "ilike" && col && val) {
            const cleanVal = val.replace(/%/g, "").toLowerCase();
            return String(row[col] || "").toLowerCase().includes(cleanVal);
          }
          if (col && val) {
            return String(row[col]) === val;
          }
          return false;
        });
      });
    }
    return this;
  }

  order(field: string, options?: { ascending?: boolean }) {
    this.sorts.push({ field, ascending: options?.ascending !== false });
    return this;
  }

  limit(count: number) {
    this.limitCount = count;
    return this;
  }

  private executeQuery(): { data: any[]; count: number } {
    const allData = getStoredData();
    let rows = (allData[this.tableName] || []).slice();

    // Apply filters
    for (const filter of this.filters) {
      rows = rows.filter(filter);
    }

    const totalCount = rows.length;

    // Apply sorting
    for (const sort of this.sorts) {
      rows.sort((a, b) => {
        const valA = a[sort.field];
        const valB = b[sort.field];
        if (valA === valB) return 0;
        if (valA === null || valA === undefined) return 1;
        if (valB === null || valB === undefined) return -1;
        if (valA < valB) return sort.ascending ? -1 : 1;
        return sort.ascending ? 1 : -1;
      });
    }

    if (this.limitCount !== undefined) {
      rows = rows.slice(0, this.limitCount);
    }

    // Hydrate relations for articles if needed
    if (this.tableName === "articles") {
      const categories = allData.categories || [];
      rows = rows.map((article) => {
        const cat = categories.find((c: any) => c.id === article.category_id);
        return {
          ...article,
          categories: cat ? { name: cat.name, slug: cat.slug } : { name: "Uncategorized", slug: "news" },
          topics: null,
          profiles: { missed_deadlines_count: 0 }
        };
      });
    }

    // Hydrate relations for topics
    if (this.tableName === "topics") {
      const categories = allData.categories || [];
      rows = rows.map((topic) => {
        const cat = categories.find((c: any) => c.id === topic.category_id);
        return {
          ...topic,
          categories: cat ? { name: cat.name, slug: cat.slug } : { name: "General", slug: "general" }
        };
      });
    }

    return {
      data: this.headOnly ? [] : rows,
      count: totalCount
    };
  }

  async range(from: number, to: number) {
    const { data, count } = this.executeQuery();
    const paged = data.slice(from, to + 1);
    return { data: paged, count, error: null };
  }

  async single() {
    const { data } = this.executeQuery();
    return { data: data[0] || null, error: data[0] ? null : { code: "PGRST116", message: "No rows found" } };
  }

  async maybeSingle() {
    const { data } = this.executeQuery();
    return { data: data[0] || null, error: null };
  }

  async insert(rows: any | any[]) {
    const allData = getStoredData();
    if (!allData[this.tableName]) allData[this.tableName] = [];
    
    const itemsToInsert = Array.isArray(rows) ? rows : [rows];
    const newItems = itemsToInsert.map((item) => ({
      id: item.id || generateId(this.tableName.slice(0, 3)),
      created_at: item.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...item
    }));

    allData[this.tableName].push(...newItems);
    saveStoredData(allData);

    return { data: Array.isArray(rows) ? newItems : newItems[0], error: null };
  }

  async update(updates: Record<string, any>) {
    const allData = getStoredData();
    const rows = allData[this.tableName] || [];
    let updatedCount = 0;

    for (let i = 0; i < rows.length; i++) {
      const matches = this.filters.every((f) => f(rows[i]));
      if (matches) {
        rows[i] = { ...rows[i], ...updates, updated_at: new Date().toISOString() };
        updatedCount++;
      }
    }

    saveStoredData(allData);
    return { data: updatedCount, error: null };
  }

  async upsert(values: any | any[]) {
    const allData = getStoredData();
    if (!allData[this.tableName]) allData[this.tableName] = [];

    const items = Array.isArray(values) ? values : [values];
    for (const item of items) {
      const existingIdx = allData[this.tableName].findIndex((r: any) => {
        if (item.id && r.id === item.id) return true;
        if (item.user_id && r.user_id === item.user_id) return true;
        return false;
      });

      if (existingIdx >= 0) {
        allData[this.tableName][existingIdx] = {
          ...allData[this.tableName][existingIdx],
          ...item,
          updated_at: new Date().toISOString()
        };
      } else {
        allData[this.tableName].push({
          id: item.id || generateId(this.tableName.slice(0, 3)),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          ...item
        });
      }
    }

    saveStoredData(allData);
    return { data: values, error: null };
  }

  async delete() {
    const allData = getStoredData();
    const rows = allData[this.tableName] || [];
    allData[this.tableName] = rows.filter((r: any) => !this.filters.every((f) => f(r)));
    saveStoredData(allData);
    return { error: null };
  }

  // Make query builder awaitable
  then<TResult1 = any, TResult2 = never>(
    onfulfilled?: ((value: { data: any[]; count: number; error: null }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    const result = this.executeQuery();
    return Promise.resolve({ data: result.data, count: result.count, error: null }).then(onfulfilled, onrejected);
  }
}

export const supabase = {
  auth: {
    signInWithPassword: async ({ email }: { email: string; password?: string }) => {
      const cleanEmail = (email || "").trim().toLowerCase();
      const allData = getStoredData();

      const userId = cleanEmail === "admin@travelradar.aero" ? "admin-user-id" : `user-${cleanEmail.replace(/[^a-z0-9]/g, "-")}`;
      const fullName = cleanEmail === "admin@travelradar.aero" ? "Admin User" : cleanEmail.split("@")[0].replace(/[._-]/g, " ");

      const mockUser: MockUser = {
        id: userId,
        email: cleanEmail,
        user_metadata: { full_name: fullName },
        app_metadata: {},
        aud: "authenticated",
        created_at: new Date().toISOString()
      };

      const session: MockSession = {
        access_token: `mock-jwt-token-${userId}`,
        token_type: "bearer",
        expires_in: 86400,
        expires_at: Math.floor(Date.now() / 1000) + 86400,
        user: mockUser
      };

      // Ensure roles exist for user
      if (!allData.user_roles) allData.user_roles = [];
      const hasRoles = allData.user_roles.some((r: any) => r.user_id === userId);

      if (!hasRoles) {
        if (cleanEmail === "admin@travelradar.aero" || cleanEmail.includes("admin")) {
          allData.user_roles.push(
            { id: generateId("ur"), user_id: userId, role: "admin" },
            { id: generateId("ur"), user_id: userId, role: "content_manager" },
            { id: generateId("ur"), user_id: userId, role: "regional_editor" },
            { id: generateId("ur"), user_id: userId, role: "author" },
            { id: generateId("ur"), user_id: userId, role: "hr" }
          );
        } else if (cleanEmail.endsWith("@travelradar.aero")) {
          allData.user_roles.push(
            { id: generateId("ur"), user_id: userId, role: "author" },
            { id: generateId("ur"), user_id: userId, role: "content_manager" },
            { id: generateId("ur"), user_id: userId, role: "regional_editor" }
          );
        } else {
          allData.user_roles.push(
            { id: generateId("ur"), user_id: userId, role: "author" },
            { id: generateId("ur"), user_id: userId, role: "user" }
          );
        }
      }

      // Ensure profile exists
      if (!allData.profiles) allData.profiles = [];
      const hasProfile = allData.profiles.some((p: any) => p.user_id === userId);
      if (!hasProfile) {
        allData.profiles.push({
          id: generateId("prof"),
          user_id: userId,
          display_name: fullName,
          avatar_url: null,
          missed_deadlines_count: 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      }

      saveStoredData(allData);
      setStoredSession(session);
      notifyAuthChange("SIGNED_IN", session);

      return { data: { user: mockUser, session }, error: null };
    },

    signUp: async ({ email, options }: { email: string; password?: string; options?: { data?: { full_name?: string } } }) => {
      const cleanEmail = (email || "").trim().toLowerCase();
      const allData = getStoredData();

      const userId = `user-${cleanEmail.replace(/[^a-z0-9]/g, "-")}`;
      const fullName = options?.data?.full_name || cleanEmail.split("@")[0].replace(/[._-]/g, " ");

      const mockUser: MockUser = {
        id: userId,
        email: cleanEmail,
        user_metadata: { full_name: fullName },
        app_metadata: {},
        aud: "authenticated",
        created_at: new Date().toISOString()
      };

      const session: MockSession = {
        access_token: `mock-jwt-token-${userId}`,
        token_type: "bearer",
        expires_in: 86400,
        expires_at: Math.floor(Date.now() / 1000) + 86400,
        user: mockUser
      };

      if (!allData.user_roles) allData.user_roles = [];
      allData.user_roles.push(
        { id: generateId("ur"), user_id: userId, role: "author" },
        { id: generateId("ur"), user_id: userId, role: "user" }
      );

      if (!allData.profiles) allData.profiles = [];
      allData.profiles.push({
        id: generateId("prof"),
        user_id: userId,
        display_name: fullName,
        avatar_url: null,
        missed_deadlines_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

      saveStoredData(allData);
      setStoredSession(session);
      notifyAuthChange("SIGNED_IN", session);

      return { data: { user: mockUser, session }, error: null };
    },

    signOut: async () => {
      setStoredSession(null);
      notifyAuthChange("SIGNED_OUT", null);
      return { error: null };
    },

    getSession: async () => {
      const session = getStoredSession();
      return { data: { session }, error: null };
    },

    onAuthStateChange: (callback: AuthCallback) => {
      authListeners.push(callback);
      const currentSession = getStoredSession();
      if (currentSession) {
        setTimeout(() => {
          try {
            callback("INITIAL_SESSION", currentSession);
          } catch (e) {
            console.error("Initial auth state callback error", e);
          }
        }, 0);
      }
      return {
        data: {
          subscription: {
            unsubscribe: () => {
              const idx = authListeners.indexOf(callback);
              if (idx >= 0) authListeners.splice(idx, 1);
            }
          }
        }
      };
    }
  },

  from: (table: string) => new MockQueryBuilder(table),

  storage: {
    from: () => ({
      upload: async (path: string, _file: any) => ({ data: { path }, error: null }),
      getPublicUrl: (path: string) => ({
        data: { publicUrl: path.startsWith("http") ? path : "https://images.unsplash.com/photo-1436491865332-7a61a109db05?w=1200" }
      })
    })
  },

  rpc: async (functionName: string, args?: any) => {
    if (functionName === "has_role") {
      const allData = getStoredData();
      const roles = allData.user_roles || [];
      const match = roles.some((r: any) => r.user_id === args?._user_id && r.role === args?._role);
      return { data: match, error: null };
    }
    return { data: true, error: null };
  }
} as any;