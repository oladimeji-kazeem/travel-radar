-- Insert categories
DELETE FROM public.categories;

INSERT INTO public.categories (id, name, slug, description, created_at) VALUES ('fc506fa0-9c01-4e75-9c92-2f4286d820a5', 'Aviation', 'aviation', 'Aviation industry news and analysis', '2026-03-28T16:20:16.306109+00:00');
INSERT INTO public.categories (id, name, slug, description, created_at) VALUES ('96bc2b5b-0a69-4e31-9313-936de72007f6', 'Airlines', 'airlines', 'Airline news, routes, and fleet updates', '2026-03-28T16:20:16.306109+00:00');
INSERT INTO public.categories (id, name, slug, description, created_at) VALUES ('48e0d41d-45d9-497a-b531-e479c193bbbb', 'Travel', 'travel', 'Travel destinations and tips', '2026-03-28T16:20:16.306109+00:00');
INSERT INTO public.categories (id, name, slug, description, created_at) VALUES ('54219abd-a9aa-442e-95a4-98f5f891b27e', 'Incidents & Accidents', 'incidents', 'Aviation incidents and accident reports', '2026-03-28T16:20:16.306109+00:00');
INSERT INTO public.categories (id, name, slug, description, created_at) VALUES ('e21bc3b5-27b5-4c64-8fb9-585e4760e85b', 'Breaking News', 'breaking-news', 'Breaking aviation and travel news', '2026-03-28T16:20:16.306109+00:00');

-- Insert articles
INSERT INTO public.articles (id, title, slug, excerpt, content, image_url, category_id, author_id, author_name, is_published, published_at, created_at, updated_at, views) VALUES ('86dc38f7-0385-4412-9417-0037f15e5273', 'Emirates Announces Record-Breaking $6.2 Billion Profit for 2026', 'emirates-record-profit-2026', 'The Dubai-based carrier has posted its highest-ever annual profit, driven by strong demand across all cabin classes.', 'Emirates Group has announced a staggering $6.2 billion net profit for the fiscal year ending March 2026, marking the highest profit in the airline''s 41-year history.

The record results were fueled by robust passenger demand, particularly in premium cabins, as well as the continued recovery of international travel post-pandemic. The airline carried over 62 million passengers during the period, a 12% increase from the previous year.

Sir Tim Clark, President of Emirates Airline, attributed the success to strategic fleet modernization and route expansion. "Our investment in next-generation aircraft and premium products has positioned us perfectly to capture the surge in global travel demand," he said.

The airline also highlighted its growing cargo division, which contributed $3.1 billion in revenue, benefiting from the boom in e-commerce logistics across Asia and the Middle East.

Emirates plans to take delivery of 15 new Airbus A350-900s and 8 Boeing 777X aircraft in the coming year, further expanding its network to over 160 destinations worldwide.', 'https://images.unsplash.com/photo-1436491865332-7a61a109db05?w=1200', 'e21bc3b5-27b5-4c64-8fb9-585e4760e85b', NULL, 'Sarah Mitchell', true, '2026-03-29T00:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', 3487);
INSERT INTO public.articles (id, title, slug, excerpt, content, image_url, category_id, author_id, author_name, is_published, published_at, created_at, updated_at, views) VALUES ('244f7247-f798-4f8d-8769-2b60428a5051', 'Boeing 797 Officially Launched with 400 Orders', 'boeing-797-launch-orders', 'Boeing has officially launched its long-awaited mid-market aircraft with an impressive order book from major airlines worldwide.', 'In a landmark announcement at the Paris Air Show, Boeing officially launched the 797 program with over 400 firm orders from 12 airlines across five continents.

The twin-aisle, twin-engine aircraft is designed to fill the gap between single-aisle narrowbodies and large widebodies, seating 225-275 passengers with a range of 5,000 nautical miles. Entry into service is planned for 2031.

United Airlines led the order book with 80 aircraft, followed by British Airways with 60 and Qantas with 45. The aircraft will be built primarily at Boeing''s new facility in Everett, Washington, using advanced composite materials.

"The 797 represents a new era in efficient, comfortable mid-range travel," said Boeing CEO Kelly Ortberg. "This aircraft will transform how airlines think about their network planning."

Industry analysts estimate the total program value at over $90 billion at list prices, making it one of the largest aircraft launches in commercial aviation history.', 'https://images.unsplash.com/photo-1559268950-2d7ceb2efa3a?w=1200', 'e21bc3b5-27b5-4c64-8fb9-585e4760e85b', NULL, 'James Robertson', true, '2026-03-28T21:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', 4168);
INSERT INTO public.articles (id, title, slug, excerpt, content, image_url, category_id, author_id, author_name, is_published, published_at, created_at, updated_at, views) VALUES ('2efc4f5a-bad9-4d25-8812-12b74d548954', 'Airbus Delivers 800th A350 as Production Ramps Up', 'airbus-800th-a350-delivery', 'The European manufacturer reaches a major milestone as it accelerates production of its popular widebody aircraft.', 'Airbus has delivered the 800th A350 to Singapore Airlines, marking a significant production milestone for the program that first entered service in January 2015.

The aircraft, an A350-900 configured in Singapore Airlines'' latest cabin product, features the airline''s award-winning business class suites and a refreshed economy cabin with wider seats and enhanced in-flight entertainment.

Airbus has ramped production to 12 aircraft per month and plans to reach 14 per month by mid-2027. The A350 family has become the backbone of long-haul operations for carriers worldwide, with over 950 aircraft on order from 50 customers.

"The A350 continues to exceed our expectations in terms of fuel efficiency and passenger comfort," said Singapore Airlines CEO Goh Choon Phong. "It''s the perfect aircraft for our ultra-long-haul routes."

The delivery event took place at Airbus'' Toulouse headquarters, attended by executives from both companies and aviation industry leaders.', 'https://images.unsplash.com/photo-1474302770737-173ee21bab63?w=1200', 'fc506fa0-9c01-4e75-9c92-2f4286d820a5', NULL, 'David Chen', true, '2026-03-28T02:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', 1371);
INSERT INTO public.articles (id, title, slug, excerpt, content, image_url, category_id, author_id, author_name, is_published, published_at, created_at, updated_at, views) VALUES ('2d38a8e1-4761-4ee4-a5c8-6ca89b3cf08b', 'Sustainable Aviation Fuel Production to Triple by 2027', 'saf-production-triple-2027', 'Major investment commitments from energy companies signal a turning point for green aviation fuel availability.', 'The International Air Transport Association (IATA) has announced that sustainable aviation fuel (SAF) production is projected to triple by 2027, reaching 15 billion liters annually.

This dramatic increase is driven by $28 billion in new investments from energy companies including Shell, TotalEnergies, and Neste. New production facilities are being constructed in the United States, Europe, and Southeast Asia.

SAF currently represents less than 1% of total jet fuel consumption, but the industry target is to reach 10% by 2030. The fuel, made from waste oils, agricultural residues, and captured CO2, can reduce lifecycle carbon emissions by up to 80%.

Several airlines have signed long-term SAF purchase agreements, with Lufthansa committing to 1.8 million tons through 2035 and Delta securing 900,000 tons from multiple suppliers.

"We are at an inflection point for sustainable aviation," said IATA Director General Willie Walsh. "The economics of SAF are improving rapidly, and regulatory frameworks are now supporting the transition."', 'https://images.unsplash.com/photo-1569154941061-e231b4725ef1?w=1200', 'fc506fa0-9c01-4e75-9c92-2f4286d820a5', NULL, 'Emma Richardson', true, '2026-03-27T02:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', 429);
INSERT INTO public.articles (id, title, slug, excerpt, content, image_url, category_id, author_id, author_name, is_published, published_at, created_at, updated_at, views) VALUES ('42c6b3de-98bb-4a8d-957d-db8b6a57c851', 'Singapore Airlines Unveils Revolutionary New First Class Suite', 'singapore-airlines-new-first-class', 'The carrier sets a new standard in luxury air travel with fully enclosed suites featuring sliding doors and a double bed.', 'Singapore Airlines has unveiled its next-generation First Class suite, setting a new benchmark for luxury air travel that the carrier promises will redefine the premium flying experience.

The new suites, designed in collaboration with BMW Designworks, feature fully enclosed private cabins with a 32-inch 4K entertainment screen, personal wardrobe, and a seat that converts into a full-flat bed measuring 78 inches in length.

In a first for commercial aviation, adjacent suites can be combined to create a double bedroom, complete with luxury linens from Italian brand Frette. Each suite also includes a personal mini-bar, wireless charging stations, and mood lighting that adjusts to the passenger''s timezone.

The suites will debut on Singapore Airlines'' Airbus A380s flying between Singapore and London, with the first aircraft entering service in October 2026.

"We''ve reimagined what''s possible at 40,000 feet," said Lee Wen Fen, Singapore Airlines'' Senior Vice President for Customer Experience. "These suites offer a level of privacy and comfort that rivals the finest hotel rooms."

The airline plans to retrofit all 12 of its A380 aircraft with the new product over the next 18 months.', 'https://images.unsplash.com/photo-1540339832862-474599807836?w=1200', '96bc2b5b-0a69-4e31-9313-936de72007f6', NULL, 'Laura Kim', true, '2026-03-28T18:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', 7792);
INSERT INTO public.articles (id, title, slug, excerpt, content, image_url, category_id, author_id, author_name, is_published, published_at, created_at, updated_at, views) VALUES ('f73698fd-1f72-49b0-9c5b-cf115fed0da8', 'Ryanair Orders 150 Boeing 737 MAX 10 Aircraft', 'ryanair-737-max-10-order', 'Europe''s largest low-cost carrier places massive order to fuel continued expansion across the continent.', 'Ryanair has placed a firm order for 150 Boeing 737 MAX 10 aircraft valued at over $22 billion at list prices, marking the largest single aircraft order in European aviation history.

The deal, which includes options for an additional 50 aircraft, will see deliveries begin in 2028 and continue through 2033. The MAX 10, Boeing''s largest single-aisle aircraft, seats up to 230 passengers in Ryanair''s high-density configuration.

CEO Michael O''Leary said the order would allow Ryanair to grow passenger numbers from the current 200 million annually to over 300 million by 2034. "The MAX 10 gives us 30% more seats per departure with 20% lower fuel consumption per seat," O''Leary said at the announcement in Dublin.

The order also includes a comprehensive spare parts and training package, with Ryanair establishing a new crew training center in Madrid to support its expanding fleet.

The airline currently operates over 600 aircraft across its mainline and Lauda Europe operations, serving more than 240 destinations in 40 countries.', 'https://images.unsplash.com/photo-1529074042216-69de9b1b5cfa?w=1200', '96bc2b5b-0a69-4e31-9313-936de72007f6', NULL, 'Mark Thompson', true, '2026-03-27T20:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', 1830);
INSERT INTO public.articles (id, title, slug, excerpt, content, image_url, category_id, author_id, author_name, is_published, published_at, created_at, updated_at, views) VALUES ('86a83d7d-eab8-464b-b7f4-e393731272df', 'Japan Sees Record 40 Million Tourist Arrivals in First Quarter', 'japan-record-tourist-arrivals-2026', 'The country''s tourism boom shows no signs of slowing as infrastructure investments pay off and the weak yen continues to attract visitors.', 'Japan has welcomed a record 40 million international tourists in the first quarter of 2026, surpassing all expectations and cementing its position as Asia''s most popular travel destination.

The Japan National Tourism Organization (JNTO) reported that arrivals were up 35% compared to the same period last year, driven by the continued weakness of the yen, expanded air connectivity, and major events including the Osaka World Expo.

South Korea, China, and Taiwan remained the top source markets, but significant growth was seen from Southeast Asia and North America. The number of American visitors increased by 45%, aided by new direct flights from multiple US cities.

The tourism boom has prompted Japan to invest heavily in infrastructure, including the expansion of Kansai International Airport, new high-speed rail connections, and the development of smart tourism zones in popular destinations like Kyoto and Hokkaido.

However, the influx has also raised concerns about overtourism in historic areas. The Japanese government has implemented reservation systems for popular sites like Fushimi Inari Shrine and Arashiyama Bamboo Grove, while promoting lesser-known destinations through its "Undiscovered Japan" campaign.', 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200', '48e0d41d-45d9-497a-b531-e479c193bbbb', NULL, 'Yuki Tanaka', true, '2026-03-28T14:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', 2731);
INSERT INTO public.articles (id, title, slug, excerpt, content, image_url, category_id, author_id, author_name, is_published, published_at, created_at, updated_at, views) VALUES ('6614100e-ce79-4fee-9720-988774827c6c', 'The Rise of Bleisure Travel: How Business Trips Are Becoming Mini-Vacations', 'bleisure-travel-trend-2026', 'A new survey reveals that 78% of business travelers now extend their trips for leisure, reshaping how hotels and airlines cater to this growing segment.', 'The line between business and leisure travel has never been blurrier, with a new Global Business Travel Association survey revealing that 78% of corporate travelers now add personal days to their business trips.

This "bleisure" trend is fundamentally reshaping the hospitality industry. Major hotel chains are responding with hybrid room designs that feature both productive workspaces and lifestyle amenities. Marriott has launched a dedicated "Work & Play" package across 500 properties, while Hilton''s new "Extended Stay Plus" concept offers co-working spaces alongside resort-style pools and fitness centers.

Airlines are also adapting, with carriers like American Airlines and Singapore Airlines offering flexible ticket options that allow travelers to extend return flights at discounted rates when combined with a business fare.

"The rigid separation of work and leisure is over," said Scott Solombrino, CEO of GBTA. "Today''s traveler expects seamless transitions between productivity and relaxation."

The trend is particularly pronounced among millennials and Gen Z professionals, with 89% reporting they have extended a business trip for personal travel in the past year. Popular bleisure destinations include Barcelona, Tokyo, Dubai, and Austin.', 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200', '48e0d41d-45d9-497a-b531-e479c193bbbb', NULL, 'Rachel Green', true, '2026-03-26T02:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', 1197);
INSERT INTO public.articles (id, title, slug, excerpt, content, image_url, category_id, author_id, author_name, is_published, published_at, created_at, updated_at, views) VALUES ('1abb7404-3b95-490f-997e-ebe3f53e9904', 'FAA Investigates Near-Miss at JFK After Runway Incursion', 'faa-jfk-runway-incursion-investigation', 'Two aircraft came within 300 feet of each other during a runway incursion at New York''s busiest airport, prompting a full investigation.', 'The Federal Aviation Administration has launched a full investigation into a runway incursion at John F. Kennedy International Airport that brought two aircraft within 300 feet of each other.

The incident occurred on Tuesday evening when a Delta Air Lines Boeing 767 preparing for takeoff on Runway 31L was forced to abort after an American Airlines Airbus A321 crossed the runway without clearance.

According to preliminary reports, the American Airlines aircraft had been instructed to hold short of the runway but continued across it, entering the path of the accelerating Delta aircraft. The Delta crew initiated a rejected takeoff at approximately 80 knots.

No injuries were reported among the combined 387 passengers and crew on both aircraft. The Delta aircraft was inspected and returned to service the following day after a brake and tire inspection.

"Safety is our absolute priority, and we are conducting a thorough investigation of this event," said FAA Administrator Mike Whitaker. "We will determine the root cause and implement any necessary corrective actions."

Both airlines have cooperated fully with the investigation, and the pilots involved have been temporarily removed from flight duties pending the review, a standard procedure for events of this nature.', 'https://images.unsplash.com/photo-1556388158-158ea5ccacbd?w=1200', '54219abd-a9aa-442e-95a4-98f5f891b27e', NULL, 'Tom Bradley', true, '2026-03-28T20:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', 3490);
INSERT INTO public.articles (id, title, slug, excerpt, content, image_url, category_id, author_id, author_name, is_published, published_at, created_at, updated_at, views) VALUES ('d769151d-b8ba-4c49-ac12-fa30c2529868', 'Turbulence Injures 14 Passengers on Transatlantic Flight', 'turbulence-injuries-transatlantic-flight', 'Severe clear-air turbulence struck a London-bound flight over the Atlantic, sending unbuckled passengers into the cabin ceiling.', 'Fourteen passengers and two crew members were injured when severe clear-air turbulence struck a United Airlines Boeing 787-9 flying from Newark to London Heathrow over the North Atlantic.

The turbulence, which lasted approximately 45 seconds, occurred at 38,000 feet about three hours into the flight. The aircraft experienced a sudden altitude deviation of approximately 200 feet, causing unbuckled passengers to be thrown from their seats.

Four passengers sustained serious injuries including broken bones, while ten others and two flight attendants received minor injuries. The aircraft diverted to Shannon Airport in Ireland, where the injured were transported to University Hospital Limerick.

United Airlines issued a statement: "The safety of our customers and crew is our top priority. We are working with aviation authorities to review this event and are providing full support to those affected."

The incident has reignited discussions about seatbelt compliance during flights. Studies indicate that clear-air turbulence events have increased by 55% over the past four decades due to climate change affecting jet stream patterns.

Aviation meteorologists note that current radar technology cannot detect clear-air turbulence, making it one of the most challenging weather phenomena for pilots to avoid.', 'https://images.unsplash.com/photo-1464037866556-6812c9d1c72e?w=1200', '54219abd-a9aa-442e-95a4-98f5f891b27e', NULL, 'Catherine Wells', true, '2026-03-26T22:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', '2026-03-29T02:39:22.216279+00:00', 2423);

