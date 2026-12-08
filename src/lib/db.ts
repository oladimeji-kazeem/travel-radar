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

const DEFAULT_PERMISSIONS = [
  { id: "p-art-create", resource: "articles", action: "create", name: "articles:create", description: "Draft and create new articles" },
  { id: "p-art-edit", resource: "articles", action: "edit", name: "articles:edit", description: "Edit own or assigned draft stories" },
  { id: "p-art-delete", resource: "articles", action: "delete", name: "articles:delete", description: "Delete articles from system" },
  { id: "p-art-publish", resource: "articles", action: "publish", name: "articles:publish", description: "Review and publish articles live" },
  { id: "p-top-manage", resource: "topics", action: "manage", name: "topics:manage", description: "Create and assign topic pool assignments" },
  { id: "p-usr-manage", resource: "users", action: "manage", name: "users:manage", description: "Manage staff accounts and role assignments" },
  { id: "p-role-manage", resource: "roles", action: "manage", name: "roles:manage", description: "Modify role permissions and matrices" },
  { id: "p-anl-view", resource: "analytics", action: "view", name: "analytics:view", description: "View traffic and readership telemetry" },
  { id: "p-hr-manage", resource: "hr", action: "manage", name: "hr:manage", description: "Manage careers, job postings, and applicants" }
];

const DEFAULT_ROLE_PERMISSIONS = [
  { id: "rp-1", role_id: "r-admin", permission_id: "p-art-create" },
  { id: "rp-2", role_id: "r-admin", permission_id: "p-art-edit" },
  { id: "rp-3", role_id: "r-admin", permission_id: "p-art-delete" },
  { id: "rp-4", role_id: "r-admin", permission_id: "p-art-publish" },
  { id: "rp-5", role_id: "r-admin", permission_id: "p-top-manage" },
  { id: "rp-6", role_id: "r-admin", permission_id: "p-usr-manage" },
  { id: "rp-7", role_id: "r-admin", permission_id: "p-role-manage" },
  { id: "rp-8", role_id: "r-admin", permission_id: "p-anl-view" },
  { id: "rp-9", role_id: "r-admin", permission_id: "p-hr-manage" },
  { id: "rp-10", role_id: "r-cm", permission_id: "p-art-create" },
  { id: "rp-11", role_id: "r-cm", permission_id: "p-art-edit" },
  { id: "rp-12", role_id: "r-cm", permission_id: "p-art-publish" },
  { id: "rp-13", role_id: "r-cm", permission_id: "p-top-manage" },
  { id: "rp-14", role_id: "r-cm", permission_id: "p-anl-view" },
  { id: "rp-15", role_id: "r-re", permission_id: "p-art-create" },
  { id: "rp-16", role_id: "r-re", permission_id: "p-art-edit" },
  { id: "rp-17", role_id: "r-re", permission_id: "p-art-publish" },
  { id: "rp-18", role_id: "r-re", permission_id: "p-anl-view" },
  { id: "rp-19", role_id: "r-author", permission_id: "p-art-create" },
  { id: "rp-20", role_id: "r-author", permission_id: "p-art-edit" },
  { id: "rp-21", role_id: "r-hr", permission_id: "p-hr-manage" }
];

const DEFAULT_PROFILES = [
  { id: "p-1", user_id: "admin-user-id", email: "admin@travelradar.aero", display_name: "Admin User", avatar_url: null, missed_deadlines_count: 0, created_at: "2026-01-15T09:00:00Z" },
  { id: "p-2", user_id: "usr-sarah", email: "sarah.mitchell@travelradar.aero", display_name: "Sarah Mitchell", avatar_url: null, missed_deadlines_count: 0, created_at: "2026-02-01T10:30:00Z" },
  { id: "p-3", user_id: "usr-james", email: "james.r@travelradar.aero", display_name: "James Robertson", avatar_url: null, missed_deadlines_count: 0, created_at: "2026-02-10T14:15:00Z" },
  { id: "p-4", user_id: "usr-david", email: "david.chen@travelradar.aero", display_name: "David Chen", avatar_url: null, missed_deadlines_count: 1, created_at: "2026-02-20T11:00:00Z" },
  { id: "p-5", user_id: "usr-emma", email: "emma.r@travelradar.aero", display_name: "Emma Richardson", avatar_url: null, missed_deadlines_count: 0, created_at: "2026-03-01T08:45:00Z" },
  { id: "p-6", user_id: "usr-laura", email: "laura.kim@travelradar.aero", display_name: "Laura Kim", avatar_url: null, missed_deadlines_count: 0, created_at: "2026-03-12T16:20:00Z" },
  { id: "p-7", user_id: "usr-tom", email: "tom.b@travelradar.aero", display_name: "Tom Bradley", avatar_url: null, missed_deadlines_count: 0, created_at: "2026-03-18T13:10:00Z" },
  { id: "p-8", user_id: "usr-yuki", email: "yuki.tanaka@travelradar.aero", display_name: "Yuki Tanaka", avatar_url: null, missed_deadlines_count: 0, created_at: "2026-03-22T09:30:00Z" },
  { id: "p-9", user_id: "usr-rachel", email: "rachel.g@travelradar.aero", display_name: "Rachel Green", avatar_url: null, missed_deadlines_count: 0, created_at: "2026-03-25T15:00:00Z" }
];

const DEFAULT_USER_ROLES = [
  { id: "ur-1", user_id: "admin-user-id", role: "admin" },
  { id: "ur-2", user_id: "usr-sarah", role: "content_manager" },
  { id: "ur-3", user_id: "usr-james", role: "regional_editor" },
  { id: "ur-4", user_id: "usr-david", role: "author" },
  { id: "ur-5", user_id: "usr-emma", role: "author" },
  { id: "ur-6", user_id: "usr-laura", role: "author" },
  { id: "ur-7", user_id: "usr-tom", role: "author" },
  { id: "ur-8", user_id: "usr-yuki", role: "author" },
  { id: "ur-9", user_id: "usr-rachel", role: "hr" }
];

const DEFAULT_ROLE_REQUESTS = [
  { id: "req-1", user_id: "usr-alex", user_name: "Alex Turner", user_email: "alex.turner@travelradar.aero", requested_role: "author", role: "author", reason: "Experienced aviation journalist covering commercial airline fleets and route expansion for 6 years.", status: "pending", created_at: "2026-11-02T14:20:00Z" },
  { id: "req-2", user_id: "usr-marcus", user_name: "Marcus Vance", user_email: "marcus.vance@travelradar.aero", requested_role: "regional_editor", role: "regional_editor", reason: "Former flight dispatcher & aviation analyst looking to manage the North America editorial desk.", status: "pending", created_at: "2026-11-03T09:15:00Z" },
  { id: "req-3", user_id: "usr-elena", user_name: "Elena Rostova", user_email: "elena.r@travelradar.aero", requested_role: "author", role: "author", reason: "Aerospace engineer with focus on SAF (Sustainable Aviation Fuel) and propulsion technology.", status: "pending", created_at: "2026-11-03T11:45:00Z" }
];

function generateSeedAnalytics(): any[] {
  const events: any[] = [];
  const paths = [
    "/",
    "/article/emirates-record-profit-2026",
    "/article/boeing-797-launch-orders",
    "/article/airbus-800th-a350-delivery",
    "/article/saf-production-triple-2027",
    "/article/singapore-airlines-new-first-class",
    "/article/ryanair-737-max-10-order",
    "/article/japan-record-tourist-arrivals-2026",
    "/article/bleisure-travel-trend-2026",
    "/category/aviation",
    "/category/airlines",
    "/category/breaking-news",
    "/category/travel",
    "/category/incidents",
    "/careers"
  ];

  const countries = [
    { name: "United Kingdom", weight: 35 },
    { name: "United States", weight: 28 },
    { name: "Germany", weight: 12 },
    { name: "United Arab Emirates", weight: 9 },
    { name: "Singapore", weight: 6 },
    { name: "France", weight: 4 },
    { name: "Japan", weight: 3 },
    { name: "Australia", weight: 3 }
  ];

  const referrers = [
    { name: "Google Search", weight: 45 },
    { name: "Direct / Bookmark", weight: 25 },
    { name: "Twitter / X", weight: 15 },
    { name: "LinkedIn", weight: 8 },
    { name: "Aviation Week", weight: 7 }
  ];

  const userAgents = [
    { ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36", device: "Desktop", browser: "Chrome", weight: 45 },
    { ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.3 Mobile/15E148 Safari/604.1", device: "Mobile", browser: "Safari", weight: 35 },
    { ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36 Edg/122.0.0.0", device: "Desktop", browser: "Edge", weight: 10 },
    { ua: "Mozilla/5.0 (iPad; CPU OS 17_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.3 Mobile/15E148 Safari/604.1", device: "Tablet", browser: "Safari", weight: 10 }
  ];

  const pickWeighted = (arr: any[]) => {
    const total = arr.reduce((acc, item) => acc + item.weight, 0);
    let r = Math.random() * total;
    for (const item of arr) {
      if (r < item.weight) return item;
      r -= item.weight;
    }
    return arr[0];
  };

  const now = Date.now();
  for (let day = 30; day >= 0; day--) {
    const daySessions = 30 + Math.floor(Math.sin(day / 2.5) * 12 + (day % 5) * 3);
    const dayBaseTime = now - day * 24 * 3600 * 1000;

    for (let s = 0; s < daySessions; s++) {
      const sessionId = `sess-${day}-${s}-${Math.random().toString(36).slice(2, 6)}`;
      const country = pickWeighted(countries).name;
      const ref = pickWeighted(referrers).name;
      const uaObj = pickWeighted(userAgents);
      const sessionStart = dayBaseTime + Math.floor(Math.random() * 24 * 3600 * 1000);
      const isBounce = Math.random() < 0.38;
      const pageCount = isBounce ? 1 : Math.floor(2 + Math.random() * 4);

      let currentTime = sessionStart;
      for (let p = 0; p < pageCount; p++) {
        const path = paths[Math.floor(Math.random() * paths.length)];
        events.push({
          id: `ev-${day}-${s}-${p}`,
          event_type: "page_view",
          page_path: path,
          session_id: sessionId,
          country: country,
          referrer: ref,
          user_agent: uaObj.ua,
          created_at: new Date(currentTime).toISOString()
        });
        currentTime += Math.floor(35000 + Math.random() * 120000);
      }
    }
  }

  return events;
}

export const DEFAULT_SYSTEM_SETTINGS = [
  { key: "smtp_host", value: "smtp.office365.com", category: "smtp", description: "SMTP Server Host" },
  { key: "smtp_port", value: "587", category: "smtp", description: "SMTP Server Port" },
  { key: "smtp_security", value: "STARTTLS", category: "smtp", description: "Security protocol (STARTTLS/TLS)" },
  { key: "smtp_user", value: "hello@travelradar.aero", category: "smtp", description: "SMTP Username / Email" },
  { key: "smtp_pass", value: "L#109420826126uh", category: "smtp", description: "SMTP Password" },
  { key: "smtp_from_name", value: "RadarDesk Editorial Desk", category: "smtp", description: "Sender display name" },
  { key: "smtp_notify_approved", value: "true", category: "smtp", description: "Notify author when article is published" },
  { key: "smtp_notify_rejected", value: "true", category: "smtp", description: "Notify author when revisions requested" },
  { key: "smtp_notify_comments", value: "true", category: "smtp", description: "Notify on new editorial comment" },
  { key: "sso_microsoft_enabled", value: "true", category: "sso", description: "Enable Microsoft 365 SSO Login" },
  { key: "sso_microsoft_tenant_id", value: "common", category: "sso", description: "Azure Entra Tenant ID (common or tenant UUID)" },
  { key: "sso_microsoft_client_id", value: "travelradar-radardesk-msal-app", category: "sso", description: "Azure Entra App (Client) ID" },
  { key: "sso_microsoft_allowed_domains", value: "travelradar.aero, radardesk.travelradar.aero", category: "sso", description: "Allowed corporate email domains" },
  { key: "sso_microsoft_default_role", value: "author", category: "sso", description: "Default role assigned to SSO accounts" },
  { key: "portal_name", value: "RadarDesk Editorial Portal", category: "general", description: "Portal Branding Title" },
  { key: "support_email", value: "hello@travelradar.aero", category: "general", description: "Editorial Support Contact Email" },
  { key: "require_editor_approval", value: "true", category: "general", description: "Require editor sign-off before publishing" },
  { key: "inline_comments_enabled", value: "true", category: "general", description: "Enable inline floating feedback on drafts" },
  { key: "wp_url", value: "https://travelradar.aero", category: "wordpress", description: "WordPress Live Site URL" },
  { key: "wp_username", value: "radardesk_sync", category: "wordpress", description: "WordPress XML-RPC Service Account Username" },
  { key: "wp_email", value: "radardesk@travelradar.aero", category: "wordpress", description: "WordPress Service Account Email" },
  { key: "wp_password", value: "ctKTn1$B2ktx)11qwrQdTL$e", category: "wordpress", description: "WordPress XML-RPC Application/Service Account Password" },
  { key: "wp_auto_sync", value: "true", category: "wordpress", description: "Automatically push articles to WordPress when published" }
];

export const DEFAULT_SEO_METRICS = [
  { id: "sm-1", metric_date: "Oct 05", clicks: 3820, impressions: 48200, ctr: 7.9, position: 11.8 },
  { id: "sm-2", metric_date: "Oct 10", clicks: 4120, impressions: 52100, ctr: 7.9, position: 11.5 },
  { id: "sm-3", metric_date: "Oct 15", clicks: 4450, impressions: 56900, ctr: 7.8, position: 11.2 },
  { id: "sm-4", metric_date: "Oct 20", clicks: 4890, impressions: 61400, ctr: 8.0, position: 10.9 },
  { id: "sm-5", metric_date: "Oct 25", clicks: 5310, impressions: 67800, ctr: 7.8, position: 10.6 },
  { id: "sm-6", metric_date: "Oct 30", clicks: 5780, impressions: 72500, ctr: 8.0, position: 10.4 },
  { id: "sm-7", metric_date: "Nov 03", clicks: 6140, impressions: 78900, ctr: 7.8, position: 10.2 },
];

export const DEFAULT_SEO_KEYWORDS = [
  { id: "kw-1", keyword: "boeing 777x flight test status", volume: 18400, position: 2, position_change: 3, clicks: 3410, impressions: 38200, ctr: "8.9%" },
  { id: "kw-2", keyword: "transatlantic flight severe turbulence", volume: 24600, position: 1, position_change: 4, clicks: 4920, impressions: 46100, ctr: "10.7%" },
  { id: "kw-3", keyword: "airbus a350 vs boeing 787 efficiency", volume: 12100, position: 4, position_change: 1, clicks: 1850, impressions: 22800, ctr: "8.1%" },
  { id: "kw-4", keyword: "jfk airport runway incursion faa", volume: 31200, position: 1, position_change: 5, clicks: 6100, impressions: 58400, ctr: "10.4%" },
  { id: "kw-5", keyword: "british airways club suite reviews", volume: 9800, position: 3, position_change: -1, clicks: 1420, impressions: 16900, ctr: "8.4%" },
  { id: "kw-6", keyword: "sustainable aviation fuel mandate 2026", volume: 8400, position: 5, position_change: 2, clicks: 940, impressions: 13200, ctr: "7.1%" },
  { id: "kw-7", keyword: "best airline miles redemption 2026", volume: 15600, position: 6, position_change: 1, clicks: 1280, impressions: 24500, ctr: "5.2%" },
];

export const DEFAULT_SEARCH_ENGINES = [
  { id: "se-1", name: "Google Search", share_percent: 83.4, color_hex: "#4285F4" },
  { id: "se-2", name: "Microsoft Bing", share_percent: 11.2, color_hex: "#00809d" },
  { id: "se-3", name: "DuckDuckGo", share_percent: 3.6, color_hex: "#de5833" },
  { id: "se-4", name: "Ecosia & Others", share_percent: 1.8, color_hex: "#10b981" },
];

export const DEFAULT_CONTENT_WORDCOUNT = [
  { id: "wc-1", word_range: "< 500w", completion_rate: 82, dwell_seconds: 110, share_rate: 3.2 },
  { id: "wc-2", word_range: "500-1000w", completion_rate: 74, dwell_seconds: 215, share_rate: 5.8 },
  { id: "wc-3", word_range: "1000-1500w", completion_rate: 69, dwell_seconds: 320, share_rate: 7.4 },
  { id: "wc-4", word_range: "1500-2500w", completion_rate: 63, dwell_seconds: 460, share_rate: 8.9 },
  { id: "wc-5", word_range: "2500w+", completion_rate: 52, dwell_seconds: 590, share_rate: 6.1 },
];

export const DEFAULT_CONTENT_DECAY = [
  { id: "cd-1", title: "Heathrow Passenger Cap Explained (2025 Retrospective)", last_updated: "5 months ago", current_views: 420, peak_views: 18400, status: "Needs Refresh" },
  { id: "cd-2", title: "A380 Return to Service Tracker by Global Airline", last_updated: "4 months ago", current_views: 890, peak_views: 24000, status: "Needs Refresh" },
  { id: "cd-3", title: "UK Air Passenger Duty Rates & Bandings", last_updated: "6 months ago", current_views: 310, peak_views: 12500, status: "Urgent Update" },
];

export const DEFAULT_AUTHOR_STATS = [
  { id: "as-1", name: "Rachel Green", role: "Senior Aviation Analyst", stories_count: 48, total_views: 384000, avg_completion: 74, top_article: "Bleisure Travel Trends Reshaping Airlines" },
  { id: "as-2", name: "Tom Bradley", role: "Safety & Technical Editor", stories_count: 36, total_views: 412000, avg_completion: 82, top_article: "FAA JFK Runway Incursion Investigation" },
  { id: "as-3", name: "Catherine Wells", role: "Fleet & Routes Correspondent", stories_count: 42, total_views: 298000, avg_completion: 69, top_article: "Turbulence Injuries on Transatlantic Flight" },
  { id: "as-4", name: "Marcus Vance", role: "Regional Editor - Europe", stories_count: 28, total_views: 194000, avg_completion: 71, top_article: "European Single Sky Mandate Realignment" },
  { id: "as-5", name: "Alex Turner", role: "Staff Writer", stories_count: 31, total_views: 178000, avg_completion: 66, top_article: "Boeing 777X Flight Performance Overhaul" },
];

export const DEFAULT_TECHNICAL_AUDIT = {
  id: "ta-1",
  health_score: 96,
  grade: "A",
  lcp_seconds: 1.38,
  inp_ms: 76,
  cls_score: 0.018,
  ttfb_ms: 210,
  indexed_pages: 1452,
  broken_links: 0,
  https_percent: 100,
  news_schema_valid: true,
  breadcrumb_schema_valid: true,
  organization_schema_valid: true,
  opengraph_valid: true,
  audit_timestamp: new Date().toISOString()
};

export const DEFAULT_COMPETITORS = [
  { id: "comp-1", name: "Travel Radar", share_of_voice: 26.4, breaking_minutes: 7.8, accuracy_score: 94, color_hex: "#20a6eb" },
  { id: "comp-2", name: "Simple Flying", share_of_voice: 31.8, breaking_minutes: 9.2, accuracy_score: 88, color_hex: "#f59e0b" },
  { id: "comp-3", name: "FlightGlobal", share_of_voice: 17.5, breaking_minutes: 18.5, accuracy_score: 96, color_hex: "#10b981" },
  { id: "comp-4", name: "Aviation Week", share_of_voice: 14.2, breaking_minutes: 24.0, accuracy_score: 98, color_hex: "#8b5cf6" },
  { id: "comp-5", name: "The Points Guy", share_of_voice: 10.1, breaking_minutes: 14.6, accuracy_score: 89, color_hex: "#ec4899" },
];

export const DEFAULT_COMPETITOR_GAPS = [
  { id: "cg-1", keyword: "boeing 777x certification timeline", travel_radar_rank: 2, top_competitor: "Aviation Week (#1)", search_volume: 18200, opportunity: "High" },
  { id: "cg-2", keyword: "airbus a321xlr inaugural routes", travel_radar_rank: 1, top_competitor: "Simple Flying (#3)", search_volume: 24500, opportunity: "Defend" },
  { id: "cg-3", keyword: "delta one lounge jfk access rules", travel_radar_rank: 5, top_competitor: "The Points Guy (#1)", search_volume: 32000, opportunity: "Target Gap" },
  { id: "cg-4", keyword: "rolls royce ultrafan engine test results", travel_radar_rank: 3, top_competitor: "FlightGlobal (#2)", search_volume: 9800, opportunity: "Medium" },
  { id: "cg-5", keyword: "qantas project sunrise a350 interior", travel_radar_rank: 2, top_competitor: "Simple Flying (#1)", search_volume: 28400, opportunity: "High" },
];

export const DEFAULT_COMPETITOR_STORIES = [
  { id: "cs-1", competitor: "Simple Flying", headline: "Lufthansa Group Places Mega Order for 40 Additional Widebody Aircraft", published_ago: "1 hour ago", angle_recommendation: "Cover fleet deployment impact on Munich & Frankfurt hubs with pilot union perspective." },
  { id: "cs-2", competitor: "FlightGlobal", headline: "FAA Issues Emergency Airworthiness Directive on GE9X High-Pressure Turbine", published_ago: "2 hours ago", angle_recommendation: "Lead with safety analysis and impact on Boeing 777-9 delivery timetable." },
  { id: "cs-3", competitor: "The Points Guy", headline: "Virgin Atlantic Flying Club Revamps Dynamic Pricing for Upper Class Redemptions", published_ago: "3 hours ago", angle_recommendation: "Publish valuation math guide showing which routes represent devaluation vs sweet spots." },
];

export const DEFAULT_CONVERSIONS = [
  { id: "conv-1", date_label: "Oct 05", newsletter: 142, affiliate: 98, memberships: 12, total: 252 },
  { id: "conv-2", date_label: "Oct 10", newsletter: 168, affiliate: 112, memberships: 16, total: 296 },
  { id: "conv-3", date_label: "Oct 15", newsletter: 185, affiliate: 124, memberships: 19, total: 328 },
  { id: "conv-4", date_label: "Oct 20", newsletter: 215, affiliate: 148, memberships: 22, total: 385 },
  { id: "conv-5", date_label: "Oct 25", newsletter: 232, affiliate: 164, memberships: 27, total: 423 },
  { id: "conv-6", date_label: "Oct 30", newsletter: 260, affiliate: 185, memberships: 31, total: 476 },
  { id: "conv-7", date_label: "Nov 03", newsletter: 284, affiliate: 198, memberships: 36, total: 518 },
];

export const DEFAULT_CONVERTING_ARTICLES = [
  { id: "ca-1", title: "Bleisure Travel Trend: How Remote Workers Score Free Airline Upgrades", category: "Deals & Points", views: 48200, conversions: 2480, cvr: "5.14%", goal: "Newsletter & Credit Cards", estimated_value: "£3,420" },
  { id: "ca-2", title: "Airbus A350 vs Boeing 787: Complete Fuel Burn & Range Guide", category: "Aviation Industry", views: 38500, conversions: 1890, cvr: "4.90%", goal: "Executive Briefing Subscriptions", estimated_value: "£2,950" },
  { id: "ca-3", title: "British Airways Club World vs Club Suite: Route-by-Route Breakdown", category: "Reviews", views: 29400, conversions: 1640, cvr: "5.57%", goal: "Flight Partner Bookings", estimated_value: "£2,680" },
  { id: "ca-4", title: "Top 7 Secret Airline Miles Sweet Spots for Transatlantic Travel in 2026", category: "Deals & Points", views: 34100, conversions: 1780, cvr: "5.21%", goal: "Loyalty Affiliate Clicks", estimated_value: "£2,340" },
];

function getStoredData(): Record<string, any[]> {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      let changed = false;

      if (parsed && parsed.categories) {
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
      }

      if (!parsed.permissions || parsed.permissions.length === 0) {
        parsed.permissions = DEFAULT_PERMISSIONS;
        parsed.role_permissions = DEFAULT_ROLE_PERMISSIONS;
        changed = true;
      }

      if (!parsed.profiles || parsed.profiles.length <= 1) {
        parsed.profiles = DEFAULT_PROFILES;
        parsed.user_roles = DEFAULT_USER_ROLES;
        changed = true;
      }

      if (!parsed.role_requests || parsed.role_requests.length === 0) {
        parsed.role_requests = DEFAULT_ROLE_REQUESTS;
        changed = true;
      }

      if (!parsed.analytics_events || parsed.analytics_events.length < 50) {
        parsed.analytics_events = generateSeedAnalytics();
        changed = true;
      }

      if (!parsed.system_settings || parsed.system_settings.length === 0) {
        parsed.system_settings = [...DEFAULT_SYSTEM_SETTINGS];
        changed = true;
      }

      if (!parsed.analytics_seo_metrics || parsed.analytics_seo_metrics.length === 0) {
        parsed.analytics_seo_metrics = [...DEFAULT_SEO_METRICS];
        parsed.analytics_seo_keywords = [...DEFAULT_SEO_KEYWORDS];
        parsed.analytics_search_engines = [...DEFAULT_SEARCH_ENGINES];
        parsed.analytics_content_wordcount = [...DEFAULT_CONTENT_WORDCOUNT];
        parsed.analytics_content_decay = [...DEFAULT_CONTENT_DECAY];
        parsed.analytics_author_stats = [...DEFAULT_AUTHOR_STATS];
        parsed.analytics_technical_audits = [{ ...DEFAULT_TECHNICAL_AUDIT }];
        parsed.analytics_competitors = [...DEFAULT_COMPETITORS];
        parsed.analytics_competitor_gaps = [...DEFAULT_COMPETITOR_GAPS];
        parsed.analytics_competitor_stories = [...DEFAULT_COMPETITOR_STORIES];
        parsed.analytics_conversions = [...DEFAULT_CONVERSIONS];
        parsed.analytics_converting_articles = [...DEFAULT_CONVERTING_ARTICLES];
        changed = true;
      }

      if (changed) {
        saveStoredData(parsed);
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
    user_roles: DEFAULT_USER_ROLES,
    profiles: DEFAULT_PROFILES,
    role_requests: DEFAULT_ROLE_REQUESTS,
    system_settings: [...DEFAULT_SYSTEM_SETTINGS],
    analytics_seo_metrics: [...DEFAULT_SEO_METRICS],
    analytics_seo_keywords: [...DEFAULT_SEO_KEYWORDS],
    analytics_search_engines: [...DEFAULT_SEARCH_ENGINES],
    analytics_content_wordcount: [...DEFAULT_CONTENT_WORDCOUNT],
    analytics_content_decay: [...DEFAULT_CONTENT_DECAY],
    analytics_author_stats: [...DEFAULT_AUTHOR_STATS],
    analytics_technical_audits: [{ ...DEFAULT_TECHNICAL_AUDIT }],
    analytics_competitors: [...DEFAULT_COMPETITORS],
    analytics_competitor_gaps: [...DEFAULT_COMPETITOR_GAPS],
    analytics_competitor_stories: [...DEFAULT_COMPETITOR_STORIES],
    analytics_conversions: [...DEFAULT_CONVERSIONS],
    analytics_converting_articles: [...DEFAULT_CONVERTING_ARTICLES],
    roles: [
      { id: "r-admin", name: "admin", description: "Full administrator privileges" },
      { id: "r-cm", name: "content_manager", description: "Manages topics, reviews and publishes content" },
      { id: "r-re", name: "regional_editor", description: "Reviews regional content submissions" },
      { id: "r-author", name: "author", description: "Claims topics and writes draft articles" },
      { id: "r-hr", name: "hr", description: "Manages job openings and candidate applications" }
    ],
    permissions: DEFAULT_PERMISSIONS,
    role_permissions: DEFAULT_ROLE_PERMISSIONS,
    comments: [],
    editorial_comments: [],
    analytics_events: generateSeedAnalytics()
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

// Query builder to handle chained database queries
class MockQueryBuilder {
  private tableName: string;
  private filters: Array<(row: any) => boolean> = [];
  private sorts: Array<{ field: string; ascending: boolean }> = [];
  private countMode?: string;
  private headOnly = false;
  private limitCount?: number;
  private operation: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
  private mutationPayload: any = null;
  private executedResult: any = null;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  select(_columns = "*", options?: { count?: string; head?: boolean }) {
    if (options?.count) this.countMode = options.count;
    if (options?.head) this.headOnly = options.head;
    return this;
  }

  insert(rows: any | any[]) {
    this.operation = 'insert';
    this.mutationPayload = rows;
    return this;
  }

  update(updates: Record<string, any>) {
    this.operation = 'update';
    this.mutationPayload = updates;
    return this;
  }

  upsert(values: any | any[]) {
    this.operation = 'upsert';
    this.mutationPayload = values;
    return this;
  }

  delete() {
    this.operation = 'delete';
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

  private execute(): { data: any; count: number; error: any } {
    if (this.executedResult) {
      return this.executedResult;
    }

    const allData = getStoredData();
    if (!allData[this.tableName]) {
      allData[this.tableName] = [];
    }

    if (this.operation === "insert") {
      const itemsToInsert = Array.isArray(this.mutationPayload) ? this.mutationPayload : [this.mutationPayload];
      const newItems = itemsToInsert.map((item) => ({
        id: item.id || generateId(this.tableName.slice(0, 3)),
        created_at: item.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
        ...item
      }));

      allData[this.tableName].push(...newItems);
      saveStoredData(allData);



      // Asynchronously sync new articles to backend API if available
      if (this.tableName === "articles") {
        for (const item of newItems) {
          fetch("/api/articles", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(item)
          }).catch(() => {});
        }
      }

      const result = {
        data: Array.isArray(this.mutationPayload) ? newItems : newItems[0],
        count: newItems.length,
        error: null
      };
      this.executedResult = result;
      return result;
    }

    if (this.operation === "update") {
      const rows = allData[this.tableName] || [];
      const updatedRows: any[] = [];

      for (let i = 0; i < rows.length; i++) {
        const matches = this.filters.length === 0 || this.filters.every((f) => f(rows[i]));
        if (matches) {
          rows[i] = { ...rows[i], ...this.mutationPayload, updated_at: new Date().toISOString() };
          updatedRows.push(rows[i]);
        }
      }

      saveStoredData(allData);

      if (this.tableName === "articles") {
        for (const item of updatedRows) {
          if (item?.id) {
            fetch(`/api/articles/${item.id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(item)
            }).catch(() => {});
          }
        }
      }

      const result = {
        data: updatedRows,
        count: updatedRows.length,
        error: null
      };
      this.executedResult = result;
      return result;
    }

    if (this.operation === "delete") {
      const rows = allData[this.tableName] || [];
      const remaining: any[] = [];
      const deleted: any[] = [];

      for (let i = 0; i < rows.length; i++) {
        const matches = this.filters.length > 0 && this.filters.every((f) => f(rows[i]));
        if (matches) {
          deleted.push(rows[i]);
        } else {
          remaining.push(rows[i]);
        }
      }

      allData[this.tableName] = remaining;
      saveStoredData(allData);



      const result = {
        data: deleted,
        count: deleted.length,
        error: null
      };
      this.executedResult = result;
      return result;
    }

    if (this.operation === "upsert") {
      const items = Array.isArray(this.mutationPayload) ? this.mutationPayload : [this.mutationPayload];
      const upserted: any[] = [];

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
          upserted.push(allData[this.tableName][existingIdx]);
        } else {
          const newItem = {
            id: item.id || generateId(this.tableName.slice(0, 3)),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            ...item
          };
          allData[this.tableName].push(newItem);
          upserted.push(newItem);
        }
      }

      saveStoredData(allData);



      const result = {
        data: Array.isArray(this.mutationPayload) ? upserted : (upserted[0] || null),
        count: upserted.length,
        error: null
      };
      this.executedResult = result;
      return result;
    }

    // Default: 'select'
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
      rows = rows.map((article: any) => {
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
      rows = rows.map((topic: any) => {
        const cat = categories.find((c: any) => c.id === topic.category_id);
        return {
          ...topic,
          categories: cat ? { name: cat.name, slug: cat.slug } : { name: "General", slug: "general" }
        };
      });
    }

    const result = {
      data: this.headOnly ? [] : rows,
      count: totalCount,
      error: null
    };
    this.executedResult = result;
    return result;
  }

  async range(from: number, to: number) {
    const { data, count, error } = this.execute();
    if (error) return { data: null, count: 0, error };
    const paged = Array.isArray(data) ? data.slice(from, to + 1) : data;
    return { data: paged, count, error: null };
  }

  async single() {
    const { data, error } = this.execute();
    if (error) return { data: null, error };
    const row = Array.isArray(data) ? data[0] : data;
    return { data: row || null, error: row ? null : { code: "PGRST116", message: "No rows found" } };
  }

  async maybeSingle() {
    const { data, error } = this.execute();
    if (error) return { data: null, error };
    const row = Array.isArray(data) ? data[0] : data;
    return { data: row || null, error: null };
  }

  // Make query builder awaitable
  then<TResult1 = any, TResult2 = never>(
    onfulfilled?: ((value: { data: any; count: number; error: any }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    const result = this.execute();
    return Promise.resolve(result).then(onfulfilled, onrejected);
  }
}

export const db = {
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

    getSsoConfig: async () => {
      const endpoints = ["/api/auth/sso/config", "http://127.0.0.1:3001/api/auth/sso/config", "http://localhost:3001/api/auth/sso/config"];
      for (const url of endpoints) {
        try {
          const res = await fetch(url);
          const contentType = res.headers.get("content-type") || "";
          if (res.ok && contentType.includes("application/json")) {
            return await res.json();
          }
        } catch (e) {
          // try next endpoint
        }
      }
      return {
        success: true,
        enabled: true,
        clientId: null,
        tenantId: "common",
        hasAzureConfig: false,
        allowedDomains: ["travelradar.aero", "radardesk.travelradar.aero"],
        defaultRole: "author"
      };
    },

    sendSsoOtp: async (email: string) => {
      const cleanEmail = email.trim().toLowerCase();
      const isAllowed = cleanEmail.endsWith("@travelradar.aero") || cleanEmail.endsWith("@radardesk.travelradar.aero") || cleanEmail === "hello@travelradar.aero" || cleanEmail === "admin@travelradar.aero" || cleanEmail === "radardesk@travelradar.aero";
      if (!isAllowed) {
        return { success: false, error: "Access restricted: Microsoft 365 SSO requires an authorized @travelradar.aero corporate account." };
      }

      const endpoints = ["/api/auth/sso/send-otp", "http://127.0.0.1:3001/api/auth/sso/send-otp", "http://localhost:3001/api/auth/sso/send-otp"];
      let lastError = "";

      for (const url of endpoints) {
        try {
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: cleanEmail })
          });
          
          const contentType = res.headers.get("content-type") || "";
          if (contentType.includes("application/json")) {
            const data = await res.json();
            if (!res.ok || !data.success) {
              return { success: false, error: data.error || "Failed to dispatch verification code" };
            }
            return { success: true, message: data.message };
          }
        } catch (err: any) {
          lastError = err.message;
        }
      }

      return { 
        success: false, 
        error: lastError || "Unable to reach the email verification server. Please ensure the backend server (node server/index.js) is running on port 3001." 
      };
    },

    verifySsoOtp: async (email: string, code: string) => {
      const cleanEmail = email.trim().toLowerCase();
      const cleanCode = code.trim();

      const endpoints = ["/api/auth/sso/verify-otp", "http://127.0.0.1:3001/api/auth/sso/verify-otp", "http://localhost:3001/api/auth/sso/verify-otp"];
      let verifiedUser: any = null;
      let session: any = null;
      let role: string = "author";
      let lastError = "";

      for (const url of endpoints) {
        try {
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: cleanEmail, code: cleanCode })
          });
          
          const contentType = res.headers.get("content-type") || "";
          if (contentType.includes("application/json")) {
            const data = await res.json();
            if (!res.ok || !data.success) {
              return { data: null, error: new Error(data.error || "Invalid verification code") };
            }
            verifiedUser = data.user;
            session = data.session;
            role = data.role;
            break;
          }
        } catch (err: any) {
          lastError = err.message;
        }
      }

      if (!verifiedUser) {
        return { 
          data: null, 
          error: new Error(lastError || "Could not verify code with identity server. Please ensure the backend server is running on port 3001.") 
        };
      }

      // Ensure user roles exist locally
      const allData = getStoredData();
      if (!allData.user_roles) allData.user_roles = [];
      const hasRole = allData.user_roles.some((r: any) => r.user_id === verifiedUser.id);
      if (!hasRole) {
        if (role === "admin" || verifiedUser.email === "hello@travelradar.aero" || verifiedUser.email === "admin@travelradar.aero") {
          allData.user_roles.push(
            { id: generateId("ur"), user_id: verifiedUser.id, role: "admin" },
            { id: generateId("ur"), user_id: verifiedUser.id, role: "content_manager" },
            { id: generateId("ur"), user_id: verifiedUser.id, role: "regional_editor" },
            { id: generateId("ur"), user_id: verifiedUser.id, role: "author" },
            { id: generateId("ur"), user_id: verifiedUser.id, role: "hr" }
          );
        } else {
          allData.user_roles.push(
            { id: generateId("ur"), user_id: verifiedUser.id, role: role || "author" },
            { id: generateId("ur"), user_id: verifiedUser.id, role: "regional_editor" }
          );
        }
      }

      if (!allData.profiles) allData.profiles = [];
      if (!allData.profiles.some((p: any) => p.user_id === verifiedUser.id)) {
        allData.profiles.push({
          id: generateId("prof"),
          user_id: verifiedUser.id,
          display_name: verifiedUser.user_metadata?.full_name || verifiedUser.email.split("@")[0],
          avatar_url: verifiedUser.user_metadata?.avatar_url,
          missed_deadlines_count: 0,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
      }

      saveStoredData(allData);


      setStoredSession(session);
      notifyAuthChange("SIGNED_IN", session);

      return { data: { user: verifiedUser, session }, error: null };
    },

    exchangeMicrosoftCode: async (code: string, redirect_uri: string) => {
      try {
        const res = await fetch("/api/auth/microsoft/code-exchange", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code, redirect_uri })
        });
        const contentType = res.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          throw new Error("Microsoft authentication service unavailable");
        }
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || "Microsoft authentication failed");
        }

        const { user: verifiedUser, session, role } = data;
        const allData = getStoredData();
        if (!allData.user_roles) allData.user_roles = [];
        
        allData.user_roles.push(
          { id: generateId("ur"), user_id: verifiedUser.id, role: role || "author" }
        );
        saveStoredData(allData);


        setStoredSession(session);
        notifyAuthChange("SIGNED_IN", session);

        return { data: { user: verifiedUser, session }, error: null };
      } catch (err: any) {
        return { data: null, error: err };
      }
    },

    signInWithMicrosoft: async (corporateEmail?: string, customName?: string) => {
      // Insecure shortcut removed. Always redirect or require OTP verification.
      return { data: null, error: new Error("Direct unverified Microsoft SSO login is disabled for security. Please verify via Office 365 OTP or Microsoft Entra ID OAuth.") };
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

  wordpress: {
    getStatus: async () => {
      const endpoints = ["/api/wordpress/status", "http://127.0.0.1:3001/api/wordpress/status", "http://localhost:3001/api/wordpress/status"];
      for (const url of endpoints) {
        try {
          const res = await fetch(url);
          const contentType = res.headers.get("content-type") || "";
          if (res.ok && contentType.includes("application/json")) {
            return await res.json();
          }
        } catch {
          // continue fallback
        }
      }
      return { success: false, connected: false, error: "Cannot reach backend service" };
    },

    testConnection: async (override?: any) => {
      const endpoints = ["/api/wordpress/test", "http://127.0.0.1:3001/api/wordpress/test", "http://localhost:3001/api/wordpress/test"];
      for (const url of endpoints) {
        try {
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(override || {})
          });
          const contentType = res.headers.get("content-type") || "";
          if (res.ok && contentType.includes("application/json")) {
            return await res.json();
          }
        } catch {
          // continue fallback
        }
      }
      return { success: false, connected: false, error: "Cannot reach backend service" };
    },

    syncArticle: async (articleOrId: any) => {
      const isObj = typeof articleOrId === "object" && articleOrId !== null;
      const targetId = isObj ? articleOrId.id : articleOrId;
      const payload = isObj ? articleOrId : { id: targetId };

      const endpoints = [
        targetId ? `/api/wordpress/sync/${targetId}` : `/api/wordpress/sync`,
        targetId ? `http://127.0.0.1:3001/api/wordpress/sync/${targetId}` : `http://127.0.0.1:3001/api/wordpress/sync`,
        targetId ? `http://localhost:3001/api/wordpress/sync/${targetId}` : `http://localhost:3001/api/wordpress/sync`
      ];

      for (const url of endpoints) {
        try {
          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          const contentType = res.headers.get("content-type") || "";
          if (contentType.includes("application/json")) {
            return await res.json();
          }
        } catch {
          // continue fallback
        }
      }
      return { success: false, error: "Cannot reach backend service (ensure server is running on port 3001)" };
    }
  },

  rpc: async (functionName: string, args?: any) => {
    const allData = getStoredData();

    if (functionName === "has_role") {
      const roles = allData.user_roles || [];
      const match = roles.some((r: any) => r.user_id === args?._user_id && r.role === args?._role);
      return { data: match, error: null };
    }

    if (functionName === "get_all_users") {
      const profiles = allData.profiles || [];
      const userRoles = allData.user_roles || [];
      const usersList = profiles.map((p: any) => {
        const roles = userRoles.filter((r: any) => r.user_id === p.user_id).map((r: any) => r.role);
        const primaryRole = roles.includes("admin")
          ? "admin"
          : roles.includes("regional_editor")
          ? "regional_editor"
          : roles.includes("content_manager")
          ? "content_manager"
          : roles.includes("author")
          ? "author"
          : roles.includes("hr")
          ? "hr"
          : (roles[0] || "user");

        return {
          id: p.user_id || p.id,
          display_name: p.display_name || "Staff Member",
          email: p.email || (p.user_id?.includes("@") ? p.user_id : `${(p.display_name || "user").toLowerCase().replace(/\s+/g, ".")}@travelradar.aero`),
          role: primaryRole,
          roles: roles,
          created_at: p.created_at || new Date().toISOString()
        };
      });
      return { data: usersList, error: null };
    }

    if (functionName === "get_pending_role_requests") {
      const requests = (allData.role_requests || []).filter((r: any) => r.status === "pending");
      const profiles = allData.profiles || [];
      const enriched = requests.map((r: any) => {
        const prof = profiles.find((p: any) => p.user_id === r.user_id);
        return {
          id: r.id,
          user_id: r.user_id,
          display_name: prof?.display_name || r.user_name || "Applicant",
          email: prof?.email || r.user_email || (r.user_id?.includes("@") ? r.user_id : "applicant@travelradar.aero"),
          requested_role: r.requested_role || r.role || "author",
          reason: r.reason || "Staff access requested",
          status: r.status,
          created_at: r.created_at
        };
      });
      return { data: enriched, error: null };
    }

    if (functionName === "assign_user_role") {
      const { target_user_id, new_role } = args || {};
      if (target_user_id && new_role) {
        if (!allData.user_roles) allData.user_roles = [];
        allData.user_roles = allData.user_roles.filter((r: any) => r.user_id !== target_user_id);
        allData.user_roles.push({
          id: `ur-${Date.now().toString(36)}`,
          user_id: target_user_id,
          role: new_role,
          created_at: new Date().toISOString()
        });
        saveStoredData(allData);


      }
      return { data: true, error: null };
    }

    if (functionName === "resolve_role_request") {
      const { request_id, resolution } = args || {};
      if (request_id && resolution) {
        if (!allData.role_requests) allData.role_requests = [];
        const req = allData.role_requests.find((r: any) => r.id === request_id);
        if (req) {
          req.status = resolution;
          req.resolved_at = new Date().toISOString();
          if (resolution === "approved") {
            const roleToAssign = req.requested_role || req.role;
            if (roleToAssign) {
              if (!allData.user_roles) allData.user_roles = [];
              allData.user_roles = allData.user_roles.filter((r: any) => r.user_id !== req.user_id);
              allData.user_roles.push({
                id: `ur-${Date.now().toString(36)}`,
                user_id: req.user_id,
                role: roleToAssign,
                created_at: new Date().toISOString()
              });
            }
          }
          saveStoredData(allData);


        }
      }
      return { data: true, error: null };
    }

    if (functionName === "reclaim_expired_topics") {
      const topics = allData.topics || [];
      const now = Date.now();
      let reclaimed = 0;
      for (const t of topics) {
        if (t.status === "claimed" && t.claimed_at && t.deadline_hours) {
          const claimedTime = new Date(t.claimed_at).getTime();
          const expireTime = claimedTime + t.deadline_hours * 3600 * 1000;
          if (now > expireTime) {
            t.status = "available";
            t.claimed_by = null;
            t.claimed_at = null;
            reclaimed++;
          }
        }
      }
      if (reclaimed > 0) {
        saveStoredData(allData);


      }
      return { data: reclaimed, error: null };
    }

    if (functionName === "get_system_settings") {
      const settings = allData.system_settings || DEFAULT_SYSTEM_SETTINGS;
      const map: Record<string, string> = {};
      settings.forEach((s: any) => {
        map[s.key || s.setting_key] = s.value || s.setting_value;
      });
      return { data: { map, list: settings }, error: null };
    }

    if (functionName === "update_system_settings") {
      const updates = args || {};
      if (!allData.system_settings) allData.system_settings = [...DEFAULT_SYSTEM_SETTINGS];
      for (const [k, v] of Object.entries(updates)) {
        const existing = allData.system_settings.find((s: any) => (s.key || s.setting_key) === k);
        if (existing) {
          existing.value = String(v);
          existing.setting_value = String(v);
          existing.updated_at = new Date().toISOString();
        } else {
          allData.system_settings.push({
            key: k,
            setting_key: k,
            value: String(v),
            setting_value: String(v),
            category: k.startsWith("smtp") ? "smtp" : k.startsWith("sso") ? "sso" : "general",
            updated_at: new Date().toISOString()
          });
        }
      }
      saveStoredData(allData);


      return { data: true, error: null };
    }

    if (functionName === "get_seo_analytics") {
      return {
        data: {
          metrics: allData.analytics_seo_metrics || DEFAULT_SEO_METRICS,
          keywords: allData.analytics_seo_keywords || DEFAULT_SEO_KEYWORDS,
          search_engines: allData.analytics_search_engines || DEFAULT_SEARCH_ENGINES,
          kpis: {
            total_clicks: "148.6K",
            clicks_change: "+18.4%",
            total_impressions: "1.92M",
            impressions_change: "+24.1%",
            avg_ctr: "7.74%",
            ctr_change: "+0.5%",
            avg_position: "10.4",
            position_change: "+2.1 pos"
          }
        },
        error: null
      };
    }

    if (functionName === "get_content_analytics") {
      return {
        data: {
          wordcount: allData.analytics_content_wordcount || DEFAULT_CONTENT_WORDCOUNT,
          decay: allData.analytics_content_decay || DEFAULT_CONTENT_DECAY,
          authors: allData.analytics_author_stats || DEFAULT_AUTHOR_STATS,
          kpis: {
            avg_completion: "69.8%",
            avg_completion_change: "+4.2%",
            avg_dwell_time: "3m 52s",
            dwell_change: "+22s",
            publishing_velocity: "4.6",
            evergreen_efficiency: "41.2%",
            monitored_stories: 248
          }
        },
        error: null
      };
    }

    if (functionName === "get_technical_seo") {
      const audits = allData.analytics_technical_audits || [DEFAULT_TECHNICAL_AUDIT];
      const latest = audits[audits.length - 1] || DEFAULT_TECHNICAL_AUDIT;
      return {
        data: latest,
        error: null
      };
    }

    if (functionName === "run_technical_seo_audit") {
      if (!allData.analytics_technical_audits) allData.analytics_technical_audits = [];
      const updatedAudit = {
        ...DEFAULT_TECHNICAL_AUDIT,
        id: `ta-${Date.now()}`,
        health_score: 97,
        lcp_seconds: 1.32,
        inp_ms: 71,
        cls_score: 0.015,
        ttfb_ms: 198,
        audit_timestamp: new Date().toISOString()
      };
      allData.analytics_technical_audits.push(updatedAudit);
      saveStoredData(allData);


      return { data: updatedAudit, error: null };
    }

    if (functionName === "get_competitor_intelligence") {
      return {
        data: {
          sov: allData.analytics_competitors || DEFAULT_COMPETITORS,
          gaps: allData.analytics_competitor_gaps || DEFAULT_COMPETITOR_GAPS,
          stories: allData.analytics_competitor_stories || DEFAULT_COMPETITOR_STORIES,
          kpis: {
            share_of_voice: "26.4%",
            sov_change: "+3.1%",
            breaking_speed: "7.8 min",
            first_to_report: "42.8%",
            gap_opportunities: 18
          }
        },
        error: null
      };
    }

    if (functionName === "get_conversion_analytics") {
      return {
        data: {
          trend: allData.analytics_conversions || DEFAULT_CONVERSIONS,
          articles: allData.analytics_converting_articles || DEFAULT_CONVERTING_ARTICLES,
          funnel: [
            { stage: "Article Pageviews", count: 284000, percentage: "100%", dropoff: "-" },
            { stage: "50%+ Scroll Depth", count: 198000, percentage: "69.7%", dropoff: "-30.3%" },
            { stage: "CTA / Partner Impression", count: 124000, percentage: "43.6%", dropoff: "-26.1%" },
            { stage: "Widget Engagement / Click", count: 21200, percentage: "7.46%", dropoff: "-36.1%" },
            { stage: "Action Completed (Signup / Lead)", count: 11840, percentage: "4.16%", dropoff: "-3.3%" },
          ],
          kpis: {
            total_conversions: "11,840",
            total_change: "+19.2%",
            overall_cvr: "4.16%",
            cvr_change: "+0.48%",
            newsletter_signups: "6,490",
            affiliate_clicks: "4,820",
            active_goals_count: 4
          }
        },
        error: null
      };
    }

    if (functionName === "sync_analytics") {
      const now = new Date().toISOString();
      if (!allData.system_settings) allData.system_settings = [...DEFAULT_SYSTEM_SETTINGS];
      const existing = allData.system_settings.find((s: any) => (s.key || s.setting_key) === "analytics_last_synced_at");
      if (existing) {
        existing.value = now;
        existing.setting_value = now;
      } else {
        allData.system_settings.push({
          key: "analytics_last_synced_at",
          setting_key: "analytics_last_synced_at",
          value: now,
          setting_value: now,
          category: "analytics"
        });
      }
      saveStoredData(allData);


      return { data: { success: true, synced_at: now }, error: null };
    }

    return { data: true, error: null };
  }
} as any;

export default db;
