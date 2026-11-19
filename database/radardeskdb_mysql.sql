-- ========================================================================
-- RADARDESKDB - MySQL Migration Schema & Seed Data
-- Database: radardeskDB / radardeskdb
-- Compatible with phpMyAdmin, MySQL 8.0+ / MariaDB 10.5+
-- ========================================================================

-- Disable foreign key checks during migration
SET FOREIGN_KEY_CHECKS = 0;

-- ------------------------------------------------------------------------
-- Table: categories
-- ------------------------------------------------------------------------
DROP TABLE IF EXISTS `categories`;
CREATE TABLE `categories` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(191) NOT NULL,
  `slug` VARCHAR(191) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `parent_id` VARCHAR(64) DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_categories_slug` (`slug`),
  KEY `idx_categories_parent_id` (`parent_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------
-- Table: profiles
-- ------------------------------------------------------------------------
DROP TABLE IF EXISTS `profiles`;
CREATE TABLE `profiles` (
  `id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(128) NOT NULL,
  `display_name` VARCHAR(191) DEFAULT NULL,
  `email` VARCHAR(191) DEFAULT NULL,
  `avatar_url` TEXT DEFAULT NULL,
  `missed_deadlines_count` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_profiles_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------
-- Table: roles
-- ------------------------------------------------------------------------
DROP TABLE IF EXISTS `roles`;
CREATE TABLE `roles` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(64) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_roles_name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------
-- Table: user_roles
-- ------------------------------------------------------------------------
DROP TABLE IF EXISTS `user_roles`;
CREATE TABLE `user_roles` (
  `id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(128) NOT NULL,
  `role` VARCHAR(64) NOT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_roles_user_role` (`user_id`, `role`),
  KEY `idx_user_roles_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------
-- Table: role_requests
-- ------------------------------------------------------------------------
DROP TABLE IF EXISTS `role_requests`;
CREATE TABLE `role_requests` (
  `id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(128) NOT NULL,
  `role` VARCHAR(64) NOT NULL,
  `reason` TEXT DEFAULT NULL,
  `status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_role_requests_user` (`user_id`),
  KEY `idx_role_requests_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------
-- Table: permissions & role_permissions
-- ------------------------------------------------------------------------
DROP TABLE IF EXISTS `permissions`;
CREATE TABLE `permissions` (
  `id` VARCHAR(64) NOT NULL,
  `resource` VARCHAR(64) NOT NULL,
  `action` VARCHAR(64) NOT NULL,
  `name` VARCHAR(128) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_permissions_name` (`name`),
  KEY `idx_permissions_resource` (`resource`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `role_permissions`;
CREATE TABLE `role_permissions` (
  `id` VARCHAR(64) NOT NULL,
  `role_id` VARCHAR(64) NOT NULL,
  `permission_id` VARCHAR(64) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_role_permission` (`role_id`, `permission_id`),
  KEY `idx_role_permissions_role` (`role_id`),
  KEY `idx_role_permissions_perm` (`permission_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------
-- Table: topics (Editorial Assignment Pool)
-- ------------------------------------------------------------------------
DROP TABLE IF EXISTS `topics`;
CREATE TABLE `topics` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `category_id` VARCHAR(64) DEFAULT NULL,
  `deadline_hours` INT NOT NULL DEFAULT 48,
  `claimed_by` VARCHAR(128) DEFAULT NULL,
  `claimed_at` DATETIME DEFAULT NULL,
  `created_by` VARCHAR(128) DEFAULT NULL,
  `status` ENUM('available', 'claimed', 'completed', 'expired') NOT NULL DEFAULT 'available',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_topics_status` (`status`),
  KEY `idx_topics_category_id` (`category_id`),
  KEY `idx_topics_claimed_by` (`claimed_by`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------
-- Table: articles
-- ------------------------------------------------------------------------
DROP TABLE IF EXISTS `articles`;
CREATE TABLE `articles` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `slug` VARCHAR(255) NOT NULL,
  `excerpt` TEXT DEFAULT NULL,
  `content` LONGTEXT DEFAULT NULL,
  `image_url` TEXT DEFAULT NULL,
  `image_credit` VARCHAR(191) DEFAULT NULL,
  `image_alt` VARCHAR(255) DEFAULT NULL,
  `category_id` VARCHAR(64) DEFAULT NULL,
  `topic_id` VARCHAR(64) DEFAULT NULL,
  `author_id` VARCHAR(128) DEFAULT NULL,
  `author_name` VARCHAR(191) DEFAULT NULL,
  `status` ENUM('draft', 'pending', 'published', 'rejected') NOT NULL DEFAULT 'draft',
  `is_published` TINYINT(1) NOT NULL DEFAULT 0,
  `views` INT NOT NULL DEFAULT 0,
  `seo_title` VARCHAR(255) DEFAULT NULL,
  `seo_description` TEXT DEFAULT NULL,
  `seo_keywords` VARCHAR(255) DEFAULT NULL,
  `wp_post_id` INT DEFAULT NULL,
  `wp_post_url` VARCHAR(500) DEFAULT NULL,
  `published_at` DATETIME DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_articles_slug` (`slug`),
  KEY `idx_articles_status` (`status`),
  KEY `idx_articles_published` (`is_published`, `published_at`),
  KEY `idx_articles_category` (`category_id`),
  KEY `idx_articles_author` (`author_id`),
  KEY `idx_articles_topic` (`topic_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------
-- Table: comments
-- ------------------------------------------------------------------------
DROP TABLE IF EXISTS `comments`;
CREATE TABLE `comments` (
  `id` VARCHAR(64) NOT NULL,
  `article_id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(128) NOT NULL,
  `author_name` VARCHAR(191) DEFAULT NULL,
  `content` TEXT NOT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_comments_article` (`article_id`),
  KEY `idx_comments_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------
-- Table: editorial_comments (Google Docs Style Inline & Draft Comments)
-- ------------------------------------------------------------------------
DROP TABLE IF EXISTS `editorial_comments`;
CREATE TABLE `editorial_comments` (
  `id` VARCHAR(64) NOT NULL,
  `article_id` VARCHAR(64) NOT NULL,
  `author_id` VARCHAR(128) NOT NULL,
  `author_name` VARCHAR(191) DEFAULT NULL,
  `author_role` VARCHAR(64) DEFAULT 'Editor',
  `selected_text` TEXT DEFAULT NULL,
  `content` TEXT NOT NULL,
  `category` VARCHAR(64) DEFAULT 'feedback',
  `status` VARCHAR(32) DEFAULT 'open',
  `resolved_by` VARCHAR(191) DEFAULT NULL,
  `resolved_at` DATETIME DEFAULT NULL,
  `parent_id` VARCHAR(64) DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ed_comments_art` (`article_id`),
  KEY `idx_ed_comments_parent` (`parent_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------
-- Table: editorial_handbooks
-- ------------------------------------------------------------------------
DROP TABLE IF EXISTS `editorial_handbooks`;
CREATE TABLE `editorial_handbooks` (
  `id` VARCHAR(64) NOT NULL,
  `slug` VARCHAR(64) NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `subtitle` TEXT DEFAULT NULL,
  `version` VARCHAR(32) NOT NULL DEFAULT 'v2026.4',
  `pdf_url` TEXT DEFAULT NULL,
  `pdf_filename` VARCHAR(191) DEFAULT NULL,
  `updated_by` VARCHAR(128) DEFAULT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_editorial_handbooks_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------
-- Table: bookmarks
-- ------------------------------------------------------------------------
DROP TABLE IF EXISTS `bookmarks`;
CREATE TABLE `bookmarks` (
  `id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(128) NOT NULL,
  `article_id` VARCHAR(64) NOT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_user_bookmark` (`user_id`, `article_id`),
  KEY `idx_bookmarks_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------
-- Table: analytics_events
-- ------------------------------------------------------------------------
DROP TABLE IF EXISTS `analytics_events`;
CREATE TABLE `analytics_events` (
  `id` VARCHAR(64) NOT NULL,
  `event_type` VARCHAR(64) NOT NULL DEFAULT 'page_view',
  `page_path` VARCHAR(255) DEFAULT NULL,
  `country` VARCHAR(64) DEFAULT NULL,
  `session_id` VARCHAR(128) DEFAULT NULL,
  `article_id` VARCHAR(64) DEFAULT NULL,
  `user_agent` TEXT DEFAULT NULL,
  `referrer` VARCHAR(255) DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_analytics_event_type` (`event_type`),
  KEY `idx_analytics_page_path` (`page_path`),
  KEY `idx_analytics_session` (`session_id`),
  KEY `idx_analytics_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------
-- Table: job_postings & job_applications (HR Management)
-- ------------------------------------------------------------------------
DROP TABLE IF EXISTS `job_postings`;
CREATE TABLE `job_postings` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `department` VARCHAR(128) NOT NULL,
  `location` VARCHAR(128) NOT NULL,
  `type` VARCHAR(64) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `status` ENUM('active', 'paused', 'closed') NOT NULL DEFAULT 'active',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_job_postings_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `job_applications`;
CREATE TABLE `job_applications` (
  `id` VARCHAR(64) NOT NULL,
  `job_id` VARCHAR(64) NOT NULL,
  `candidate_name` VARCHAR(191) NOT NULL,
  `candidate_email` VARCHAR(191) NOT NULL,
  `resume_url` TEXT DEFAULT NULL,
  `cover_letter` TEXT DEFAULT NULL,
  `status` ENUM('applied', 'reviewing', 'interviewing', 'offered', 'rejected') NOT NULL DEFAULT 'applied',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_job_applications_job` (`job_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------
-- Table: system_settings (Configuration for SMTP, Office 365, SSO & Portal)
-- ------------------------------------------------------------------------
DROP TABLE IF EXISTS `system_settings`;
CREATE TABLE `system_settings` (
  `setting_key` VARCHAR(100) NOT NULL,
  `setting_value` TEXT NOT NULL,
  `category` VARCHAR(50) NOT NULL DEFAULT 'general',
  `description` VARCHAR(255) DEFAULT NULL,
  `updated_at` DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`),
  KEY `idx_settings_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------------------
-- Analytics Modules: SEO, Content, Technical SEO, Competitors, Conversions
-- ------------------------------------------------------------------------
DROP TABLE IF EXISTS `analytics_seo_metrics`;
CREATE TABLE `analytics_seo_metrics` (
  `id` VARCHAR(64) NOT NULL,
  `metric_date` VARCHAR(32) NOT NULL,
  `clicks` INT NOT NULL DEFAULT 0,
  `impressions` INT NOT NULL DEFAULT 0,
  `ctr` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `position` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_seo_date` (`metric_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `analytics_seo_keywords`;
CREATE TABLE `analytics_seo_keywords` (
  `id` VARCHAR(64) NOT NULL,
  `keyword` VARCHAR(255) NOT NULL,
  `volume` INT NOT NULL DEFAULT 0,
  `position` INT NOT NULL DEFAULT 0,
  `position_change` INT NOT NULL DEFAULT 0,
  `clicks` INT NOT NULL DEFAULT 0,
  `impressions` INT NOT NULL DEFAULT 0,
  `ctr` VARCHAR(16) NOT NULL DEFAULT '0%',
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_keyword` (`keyword`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `analytics_search_engines`;
CREATE TABLE `analytics_search_engines` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(64) NOT NULL,
  `share_percent` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `color_hex` VARCHAR(16) NOT NULL DEFAULT '#20a6eb',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `analytics_content_wordcount`;
CREATE TABLE `analytics_content_wordcount` (
  `id` VARCHAR(64) NOT NULL,
  `word_range` VARCHAR(64) NOT NULL,
  `completion_rate` INT NOT NULL DEFAULT 0,
  `dwell_seconds` INT NOT NULL DEFAULT 0,
  `share_rate` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `analytics_content_decay`;
CREATE TABLE `analytics_content_decay` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `last_updated` VARCHAR(64) NOT NULL,
  `current_views` INT NOT NULL DEFAULT 0,
  `peak_views` INT NOT NULL DEFAULT 0,
  `status` VARCHAR(64) NOT NULL DEFAULT 'Needs Refresh',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `analytics_author_stats`;
CREATE TABLE `analytics_author_stats` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(128) NOT NULL,
  `role` VARCHAR(128) NOT NULL,
  `stories_count` INT NOT NULL DEFAULT 0,
  `total_views` INT NOT NULL DEFAULT 0,
  `avg_completion` INT NOT NULL DEFAULT 0,
  `top_article` VARCHAR(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `analytics_technical_audits`;
CREATE TABLE `analytics_technical_audits` (
  `id` VARCHAR(64) NOT NULL,
  `health_score` INT NOT NULL DEFAULT 96,
  `grade` VARCHAR(16) NOT NULL DEFAULT 'A',
  `lcp_seconds` DECIMAL(4,2) NOT NULL DEFAULT 1.38,
  `inp_ms` INT NOT NULL DEFAULT 76,
  `cls_score` DECIMAL(5,3) NOT NULL DEFAULT 0.018,
  `ttfb_ms` INT NOT NULL DEFAULT 210,
  `indexed_pages` INT NOT NULL DEFAULT 1452,
  `broken_links` INT NOT NULL DEFAULT 0,
  `https_percent` INT NOT NULL DEFAULT 100,
  `news_schema_valid` TINYINT(1) NOT NULL DEFAULT 1,
  `breadcrumb_schema_valid` TINYINT(1) NOT NULL DEFAULT 1,
  `organization_schema_valid` TINYINT(1) NOT NULL DEFAULT 1,
  `opengraph_valid` TINYINT(1) NOT NULL DEFAULT 1,
  `audit_timestamp` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `analytics_competitors`;
CREATE TABLE `analytics_competitors` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(128) NOT NULL,
  `share_of_voice` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `breaking_minutes` DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  `accuracy_score` INT NOT NULL DEFAULT 90,
  `color_hex` VARCHAR(16) NOT NULL DEFAULT '#20a6eb',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `analytics_competitor_gaps`;
CREATE TABLE `analytics_competitor_gaps` (
  `id` VARCHAR(64) NOT NULL,
  `keyword` VARCHAR(255) NOT NULL,
  `travel_radar_rank` INT NOT NULL DEFAULT 1,
  `top_competitor` VARCHAR(128) NOT NULL,
  `search_volume` INT NOT NULL DEFAULT 0,
  `opportunity` VARCHAR(32) NOT NULL DEFAULT 'Medium',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `analytics_competitor_stories`;
CREATE TABLE `analytics_competitor_stories` (
  `id` VARCHAR(64) NOT NULL,
  `competitor` VARCHAR(128) NOT NULL,
  `headline` VARCHAR(255) NOT NULL,
  `published_ago` VARCHAR(64) NOT NULL,
  `angle_recommendation` TEXT NOT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `analytics_conversions`;
CREATE TABLE `analytics_conversions` (
  `id` VARCHAR(64) NOT NULL,
  `date_label` VARCHAR(32) NOT NULL,
  `newsletter` INT NOT NULL DEFAULT 0,
  `affiliate` INT NOT NULL DEFAULT 0,
  `memberships` INT NOT NULL DEFAULT 0,
  `total` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP TABLE IF EXISTS `analytics_converting_articles`;
CREATE TABLE `analytics_converting_articles` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `category` VARCHAR(128) NOT NULL,
  `views` INT NOT NULL DEFAULT 0,
  `conversions` INT NOT NULL DEFAULT 0,
  `cvr` VARCHAR(16) NOT NULL DEFAULT '0%',
  `goal` VARCHAR(128) NOT NULL,
  `estimated_value` VARCHAR(32) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;

-- ========================================================================
-- SEED DATA INSERTION
-- ========================================================================

-- Insert Categories & Subcategories
INSERT INTO `categories` (`id`, `name`, `slug`, `description`, `parent_id`) VALUES
  ('fc506fa0-9c01-4e75-9c92-2f4286d820a5', 'Aviation', 'aviation', 'Aviation industry news, aircraft technology, and commercial analysis', NULL),
  ('96bc2b5b-0a69-4e31-9313-936de72007f6', 'Airlines', 'airlines', 'Global airline fleet updates, route developments, and carrier insights', NULL),
  ('48e0d41d-45d9-497a-b531-e479c193bbbb', 'Travel', 'travel', 'Destination spotlights, luxury journeys, and smart travel tips', NULL),
  ('54219abd-a9aa-442e-95a4-98f5f891b27e', 'Incidents & Accidents', 'incidents', 'Aviation safety reports, official findings, and investigative deep dives', NULL),
  ('e21bc3b5-27b5-4c64-8fb9-585e4760e85b', 'Live News', 'breaking-news', 'Real-time aviation alerts and breaking travel headlines', NULL),
  ('c1111111-aaaa-4444-9999-000000000001', 'Aircraft Sales', 'aircraft-sales', 'Airliner orders, pre-owned business jets, and aircraft market transactions', NULL),
  ('c2222222-aaaa-4444-9999-000000000002', 'Deals & Points', 'deals-points', 'Flash airfare sales, loyalty award redemptions, and premium travel hacks', NULL),
  ('c3333333-aaaa-4444-9999-000000000003', 'Reviews', 'reviews', 'Flight reviews, airport lounges, luxury hotels, and rewards credit cards', NULL),
  -- Subcategories: Aviation
  ('sub-av-1', 'Commercial Aviation', 'commercial-aviation', 'Airline operations, routes, fleet developments, and network strategy', 'fc506fa0-9c01-4e75-9c92-2f4286d820a5'),
  ('sub-av-2', 'Business Aviation', 'business-aviation', 'Corporate aircraft, private charter services, and executive travel', 'fc506fa0-9c01-4e75-9c92-2f4286d820a5'),
  ('sub-av-3', 'Cargo & Freight', 'cargo-freight', 'Global air cargo logistics, freight hubs, and dedicated freighters', 'fc506fa0-9c01-4e75-9c92-2f4286d820a5'),
  ('sub-av-4', 'Military & Defense', 'military-defense', 'Air defense technology, tactical transports, and aerospace innovation', 'fc506fa0-9c01-4e75-9c92-2f4286d820a5'),
  -- Subcategories: Airlines
  ('sub-al-1', 'Global Carriers', 'global-carriers', 'International flag carriers, long-haul networks, and mega-hubs', '96bc2b5b-0a69-4e31-9313-936de72007f6'),
  ('sub-al-2', 'Low-Cost Carriers', 'low-cost-carriers', 'Budget airlines, low-fare routes, and point-to-point networks', '96bc2b5b-0a69-4e31-9313-936de72007f6'),
  ('sub-al-3', 'Regional Airlines', 'regional-airlines', 'Feeder networks, turboprops, and regional commuter developments', '96bc2b5b-0a69-4e31-9313-936de72007f6'),
  ('sub-al-4', 'Airline Alliances', 'airline-alliances', 'Star Alliance, oneworld, SkyTeam partnerships, and joint ventures', '96bc2b5b-0a69-4e31-9313-936de72007f6'),
  -- Subcategories: Travel
  ('sub-tr-1', 'Destinations', 'destinations', 'Curated destination spotlights, transit guides, and itinerary highlights', '48e0d41d-45d9-497a-b531-e479c193bbbb'),
  ('sub-tr-2', 'Travel Tips & Hacks', 'travel-tips-hacks', 'Airport security tricks, packing essentials, and travel efficiency', '48e0d41d-45d9-497a-b531-e479c193bbbb'),
  ('sub-tr-3', 'Luxury Travel', 'luxury-travel', 'Five-star resorts, private suites, and bespoke luxury travel experiences', '48e0d41d-45d9-497a-b531-e479c193bbbb'),
  ('sub-tr-4', 'Sustainable Travel', 'sustainable-travel', 'Eco-friendly tourism, carbon offsets, and low-impact exploration', '48e0d41d-45d9-497a-b531-e479c193bbbb'),
  -- Subcategories: Incidents
  ('sub-in-1', 'Accident Reports', 'accident-reports', 'Official safety board investigations and verified accident findings', '54219abd-a9aa-442e-95a4-98f5f891b27e'),
  ('sub-in-2', 'Safety Innovations', 'safety-innovations', 'Next-gen avionics, runway warning systems, and flight safety gear', '54219abd-a9aa-442e-95a4-98f5f891b27e'),
  ('sub-in-3', 'Regulatory Updates', 'regulatory-updates', 'FAA, EASA, ICAO safety directives and mandatory airworthiness rules', '54219abd-a9aa-442e-95a4-98f5f891b27e'),
  ('sub-in-4', 'Investigations', 'investigations', 'In-depth investigative reports into aviation occurrences and hearings', '54219abd-a9aa-442e-95a4-98f5f891b27e'),
  -- Subcategories: Aircraft Sales
  ('sub-as-1', 'Commercial Aircraft', 'commercial-aircraft', 'Airliner transactions, commercial fleet purchases, and lease agreements', 'c1111111-aaaa-4444-9999-000000000001'),
  ('sub-as-2', 'Private Jets', 'private-jets', 'Pre-owned and factory-new business jets and executive turboprops', 'c1111111-aaaa-4444-9999-000000000001'),
  ('sub-as-3', 'Helicopters', 'helicopters', 'Civil rotorcraft, offshore transport helicopters, and utility aircraft', 'c1111111-aaaa-4444-9999-000000000001'),
  ('sub-as-4', 'Parts & Leasing', 'parts-leasing', 'Aircraft engine leasing, spare part inventory, and aircraft financing', 'c1111111-aaaa-4444-9999-000000000001'),
  -- Subcategories: Deals & Points
  ('sub-dp-1', 'Flight Deals', 'flight-deals', 'Mistake fares, premium economy deals, and flash airfare promotions', 'c2222222-aaaa-4444-9999-000000000002'),
  ('sub-dp-2', 'Hotel Offers', 'hotel-offers', 'Luxury property promotions, weekend stay discounts, and suite upgrades', 'c2222222-aaaa-4444-9999-000000000002'),
  ('sub-dp-3', 'Points & Miles', 'points-miles', 'Frequent flyer programs, redemption sweet spots, and mileage transfers', 'c2222222-aaaa-4444-9999-000000000002'),
  ('sub-dp-4', 'Travel Gear Deals', 'travel-gear-deals', 'Discounts on noise-canceling headphones, carry-on bags, and travel gear', 'c2222222-aaaa-4444-9999-000000000002'),
  -- Subcategories: Reviews
  ('sub-rv-1', 'Flight Reviews', 'flight-reviews', 'Firsthand cabin reviews across Economy, Premium, Business, and First', 'c3333333-aaaa-4444-9999-000000000003'),
  ('sub-rv-2', 'Lounge Reviews', 'lounge-reviews', 'Comprehensive airport lounge ratings, culinary reviews, and amenities', 'c3333333-aaaa-4444-9999-000000000003'),
  ('sub-rv-3', 'Hotel & Resort Reviews', 'hotel-resort-reviews', 'Unbiased reviews of top airport hotels and luxury resorts worldwide', 'c3333333-aaaa-4444-9999-000000000003'),
  ('sub-rv-4', 'Credit Card Reviews', 'credit-card-reviews', 'Travel credit card comparisons, lounge perks, and welcome bonuses', 'c3333333-aaaa-4444-9999-000000000003')
ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `description`=VALUES(`description`), `parent_id`=VALUES(`parent_id`);

-- Insert Roles
INSERT INTO `roles` (`id`, `name`, `description`) VALUES
  ('r-admin', 'admin', 'Full administrator privileges and platform access'),
  ('r-cm', 'content_manager', 'Manages topics, reviews, and publishes content'),
  ('r-re', 'regional_editor', 'Reviews regional content submissions and editor desk'),
  ('r-author', 'author', 'Claims topics, drafts stories, and submits for review'),
  ('r-hr', 'hr', 'Manages job openings and candidate applications')
ON DUPLICATE KEY UPDATE `description`=VALUES(`description`);

-- Insert Permissions
INSERT INTO `permissions` (`id`, `resource`, `action`, `name`, `description`) VALUES
  ('p-art-create', 'articles', 'create', 'articles:create', 'Draft and create new articles'),
  ('p-art-edit', 'articles', 'edit', 'articles:edit', 'Edit own or assigned draft stories'),
  ('p-art-delete', 'articles', 'delete', 'articles:delete', 'Delete articles from system'),
  ('p-art-publish', 'articles', 'publish', 'articles:publish', 'Review and publish articles live'),
  ('p-top-manage', 'topics', 'manage', 'topics:manage', 'Create and assign topic pool assignments'),
  ('p-usr-manage', 'users', 'manage', 'users:manage', 'Manage staff accounts and role assignments'),
  ('p-role-manage', 'roles', 'manage', 'roles:manage', 'Modify role permissions and matrices'),
  ('p-anl-view', 'analytics', 'view', 'analytics:view', 'View traffic and readership telemetry'),
  ('p-hr-manage', 'hr', 'manage', 'hr:manage', 'Manage careers, job postings, and applicants')
ON DUPLICATE KEY UPDATE `description`=VALUES(`description`);

-- Insert Role Permissions
INSERT INTO `role_permissions` (`id`, `role_id`, `permission_id`) VALUES
  ('rp-1', 'r-admin', 'p-art-create'),
  ('rp-2', 'r-admin', 'p-art-edit'),
  ('rp-3', 'r-admin', 'p-art-delete'),
  ('rp-4', 'r-admin', 'p-art-publish'),
  ('rp-5', 'r-admin', 'p-top-manage'),
  ('rp-6', 'r-admin', 'p-usr-manage'),
  ('rp-7', 'r-admin', 'p-role-manage'),
  ('rp-8', 'r-admin', 'p-anl-view'),
  ('rp-9', 'r-admin', 'p-hr-manage'),
  ('rp-10', 'r-cm', 'p-art-create'),
  ('rp-11', 'r-cm', 'p-art-edit'),
  ('rp-12', 'r-cm', 'p-art-publish'),
  ('rp-13', 'r-cm', 'p-top-manage'),
  ('rp-14', 'r-cm', 'p-anl-view'),
  ('rp-15', 'r-re', 'p-art-create'),
  ('rp-16', 'r-re', 'p-art-edit'),
  ('rp-17', 'r-re', 'p-art-publish'),
  ('rp-18', 'r-re', 'p-anl-view'),
  ('rp-19', 'r-author', 'p-art-create'),
  ('rp-20', 'r-author', 'p-art-edit'),
  ('rp-21', 'r-hr', 'p-hr-manage')
ON DUPLICATE KEY UPDATE `permission_id`=VALUES(`permission_id`);

-- Insert Default Admin Profile & Roles
INSERT INTO `profiles` (`id`, `user_id`, `display_name`, `email`, `avatar_url`, `missed_deadlines_count`) VALUES
  ('p-admin', 'admin-user-id', 'Admin User', 'admin@travelradar.aero', NULL, 0),
  ('p-2', 'usr-sarah', 'Sarah Mitchell', 'sarah.mitchell@travelradar.aero', NULL, 0),
  ('p-3', 'usr-james', 'James Robertson', 'james.r@travelradar.aero', NULL, 0),
  ('p-4', 'usr-david', 'David Chen', 'david.chen@travelradar.aero', NULL, 1),
  ('p-5', 'usr-emma', 'Emma Richardson', 'emma.r@travelradar.aero', NULL, 0),
  ('p-6', 'usr-laura', 'Laura Kim', 'laura.kim@travelradar.aero', NULL, 0),
  ('p-7', 'usr-tom', 'Tom Bradley', 'tom.b@travelradar.aero', NULL, 0),
  ('p-8', 'usr-yuki', 'Yuki Tanaka', 'yuki.tanaka@travelradar.aero', NULL, 0),
  ('p-9', 'usr-rachel', 'Rachel Green', 'rachel.g@travelradar.aero', NULL, 0)
ON DUPLICATE KEY UPDATE `display_name`=VALUES(`display_name`), `email`=VALUES(`email`);

INSERT INTO `user_roles` (`id`, `user_id`, `role`) VALUES
  ('ur-1', 'admin-user-id', 'admin'),
  ('ur-2', 'usr-sarah', 'content_manager'),
  ('ur-3', 'usr-james', 'regional_editor'),
  ('ur-4', 'usr-david', 'author'),
  ('ur-5', 'usr-emma', 'author'),
  ('ur-6', 'usr-laura', 'author'),
  ('ur-7', 'usr-tom', 'author'),
  ('ur-8', 'usr-yuki', 'author'),
  ('ur-9', 'usr-rachel', 'hr')
ON DUPLICATE KEY UPDATE `role`=VALUES(`role`);

-- Insert Access Requests
INSERT INTO `role_requests` (`id`, `user_id`, `role`, `reason`, `status`) VALUES
  ('req-1', 'usr-alex', 'author', 'Experienced aviation journalist covering commercial airline fleets and route expansion for 6 years.', 'pending'),
  ('req-2', 'usr-marcus', 'regional_editor', 'Former flight dispatcher & aviation analyst looking to manage the North America editorial desk.', 'pending'),
  ('req-3', 'usr-elena', 'author', 'Aerospace engineer with focus on SAF (Sustainable Aviation Fuel) and propulsion technology.', 'pending')
ON DUPLICATE KEY UPDATE `reason`=VALUES(`reason`), `status`=VALUES(`status`);

-- Insert Editorial Handbooks & AP Style Guides
INSERT INTO `editorial_handbooks` (`id`, `slug`, `title`, `subtitle`, `version`, `pdf_url`, `pdf_filename`) VALUES
  ('hb-1', 'handbook', 'RadarDesk Editorial Operations & Standards Handbook', 'Official editorial policies, sourcing rules, ethics, corrections protocol, and deadline standards for all Travel Radar journalists.', 'v2026.4', '/handbook.pdf', 'RadarDesk_Editorial_Handbook_2026.pdf'),
  ('hb-2', 'ap-style', 'RadarDesk Aviation AP Style & Terminology Guide', 'Comprehensive industry nomenclature, manufacturer model hyphenation, airline corporate names, IATA/ICAO airport standards, and metrics.', 'v2026.4', '/ap-style-guide.pdf', 'RadarDesk_Aviation_AP_Style_Guide_2026.pdf')
ON DUPLICATE KEY UPDATE `version`=VALUES(`version`), `pdf_url`=VALUES(`pdf_url`);

-- Insert Editorial Topic Pool
INSERT INTO `topics` (`id`, `title`, `description`, `status`, `category_id`, `deadline_hours`, `claimed_by`, `claimed_at`) VALUES
  ('t-1', 'Boom Supersonic XB-1 Flight Test Milestones', 'Analyze the latest supersonic test flights, aerodynamic data, and FAA certification pathway.', 'available', 'fc506fa0-9c01-4e75-9c92-2f4286d820a5', 48, NULL, NULL),
  ('t-2', 'Middle East Airspace Routing & Fuel Economics', 'Deep dive into rerouted flight corridors, increased block times, and airline profit margin implications.', 'available', 'e21bc3b5-27b5-4c64-8fb9-585e4760e85b', 24, NULL, NULL),
  ('t-3', 'Next-Gen Premium Economy Passenger Yield Trends', 'Review global carrier seating configuration choices and business traveler booking shifts.', 'available', '96bc2b5b-0a69-4e31-9313-936de72007f6', 72, NULL, NULL)
ON DUPLICATE KEY UPDATE `title`=VALUES(`title`), `description`=VALUES(`description`), `status`=VALUES(`status`);

-- Insert Seed Articles
INSERT INTO `articles` (`id`, `title`, `slug`, `excerpt`, `content`, `image_url`, `category_id`, `author_id`, `author_name`, `is_published`, `status`, `published_at`, `views`) VALUES
  (
    '86dc38f7-0385-4412-9417-0037f15e5273',
    'Emirates Announces Record-Breaking $6.2 Billion Profit for 2026',
    'emirates-record-profit-2026',
    'The Dubai-based carrier has posted its highest-ever annual profit, driven by strong demand across all cabin classes.',
    '<p>Emirates Group has announced a staggering $6.2 billion net profit for the fiscal year ending March 2026, marking the highest profit in the airline''s 41-year history.</p><p>The record results were fueled by robust passenger demand, particularly in premium cabins, as well as the continued recovery of international travel post-pandemic. The airline carried over 62 million passengers during the period, a 12% increase from the previous year.</p><blockquote>"Our investment in next-generation aircraft and premium products has positioned us perfectly to capture the surge in global travel demand," said Sir Tim Clark, President of Emirates Airline.</blockquote><p>The airline also highlighted its growing cargo division, which contributed $3.1 billion in revenue, benefiting from the boom in e-commerce logistics across Asia and the Middle East.</p><p>Emirates plans to take delivery of 15 new Airbus A350-900s and 8 Boeing 777X aircraft in the coming year, further expanding its network to over 160 destinations worldwide.</p>',
    'https://images.unsplash.com/photo-1436491865332-7a61a109db05?w=1200',
    'e21bc3b5-27b5-4c64-8fb9-585e4760e85b',
    'admin-user-id',
    'Sarah Mitchell',
    1,
    'published',
    '2026-03-29 00:39:22',
    3487
  ),
  (
    '244f7247-f798-4f8d-8769-2b60428a5051',
    'Boeing 797 Officially Launched with 400 Orders',
    'boeing-797-launch-orders',
    'Boeing has officially launched its long-awaited mid-market aircraft with an impressive order book from major airlines worldwide.',
    '<p>In a landmark announcement at the Paris Air Show, Boeing officially launched the 797 program with over 400 firm orders from 12 airlines across five continents.</p><p>The twin-aisle, twin-engine aircraft is designed to fill the gap between single-aisle narrowbodies and large widebodies, seating 225-275 passengers with a range of 5,000 nautical miles. Entry into service is planned for 2031.</p><p>United Airlines led the order book with 80 aircraft, followed by British Airways with 60 and Qantas with 45. The aircraft will be built primarily at Boeing''s new facility in Everett, Washington, using advanced composite materials.</p>',
    'https://images.unsplash.com/photo-1559268950-2d7ceb2efa3a?w=1200',
    'e21bc3b5-27b5-4c64-8fb9-585e4760e85b',
    'admin-user-id',
    'James Robertson',
    1,
    'published',
    '2026-03-28 21:39:22',
    4168
  ),
  (
    '2efc4f5a-bad9-4d25-8812-12b74d548954',
    'Airbus Delivers 800th A350 as Production Ramps Up',
    'airbus-800th-a350-delivery',
    'The European manufacturer reaches a major milestone as it accelerates production of its popular widebody aircraft.',
    '<p>Airbus has delivered the 800th A350 to Singapore Airlines, marking a significant production milestone for the program that first entered service in January 2015.</p><p>The aircraft, an A350-900 configured in Singapore Airlines'' latest cabin product, features the airline''s award-winning business class suites and a refreshed economy cabin with wider seats and enhanced in-flight entertainment.</p><p>Airbus has ramped production to 12 aircraft per month and plans to reach 14 per month by mid-2027.</p>',
    'https://images.unsplash.com/photo-1474302770737-173ee21bab63?w=1200',
    'fc506fa0-9c01-4e75-9c92-2f4286d820a5',
    'admin-user-id',
    'David Chen',
    1,
    'published',
    '2026-03-28 02:39:22',
    1371
  ),
  (
    '2d38a8e1-4761-4ee4-a5c8-6ca89b3cf08b',
    'Sustainable Aviation Fuel Production to Triple by 2027',
    'saf-production-triple-2027',
    'Major investment commitments from energy companies signal a turning point for green aviation fuel availability.',
    '<p>The International Air Transport Association (IATA) has announced that sustainable aviation fuel (SAF) production is projected to triple by 2027, reaching 15 billion liters annually.</p><p>This dramatic increase is driven by $28 billion in new investments from energy companies including Shell, TotalEnergies, and Neste. New production facilities are being constructed across the globe.</p>',
    'https://images.unsplash.com/photo-1569154941061-e231b4725ef1?w=1200',
    'fc506fa0-9c01-4e75-9c92-2f4286d820a5',
    'admin-user-id',
    'Emma Richardson',
    1,
    'published',
    '2026-03-27 02:39:22',
    429
  ),
  (
    '42c6b3de-98bb-4a8d-957d-db8b6a57c851',
    'Singapore Airlines Unveils Revolutionary New First Class Suite',
    'singapore-airlines-new-first-class',
    'The carrier sets a new standard in luxury air travel with fully enclosed suites featuring sliding doors and a double bed.',
    '<p>Singapore Airlines has unveiled its next-generation First Class suite, setting a new benchmark for luxury air travel that the carrier promises will redefine the premium flying experience.</p><p>The new suites, designed in collaboration with BMW Designworks, feature fully enclosed private cabins with a 32-inch 4K entertainment screen, personal wardrobe, and a seat that converts into a full-flat bed.</p>',
    'https://images.unsplash.com/photo-1540339832862-474599807836?w=1200',
    '96bc2b5b-0a69-4e31-9313-936de72007f6',
    'admin-user-id',
    'Laura Kim',
    1,
    'published',
    '2026-03-28 18:39:22',
    7792
  ),
  (
    'f73698fd-1f72-49b0-9c5b-cf115fed0da8',
    'Ryanair Orders 150 Boeing 737 MAX 10 Aircraft',
    'ryanair-737-max-10-order',
    'Europe''s largest low-cost carrier places massive order to fuel continued expansion across the continent.',
    '<p>Ryanair has placed a firm order for 150 Boeing 737 MAX 10 aircraft valued at over $22 billion at list prices, marking the largest single aircraft order in European aviation history.</p><p>The deal, which includes options for an additional 50 aircraft, will see deliveries begin in 2028 and continue through 2033.</p>',
    'https://images.unsplash.com/photo-1529074042216-69de9b1b5cfa?w=1200',
    '96bc2b5b-0a69-4e31-9313-936de72007f6',
    'admin-user-id',
    'Mark Thompson',
    1,
    'published',
    '2026-03-27 20:39:22',
    1830
  ),
  (
    '86a83d7d-eab8-464b-b7f4-e393731272df',
    'Japan Sees Record 40 Million Tourist Arrivals in First Quarter',
    'japan-record-tourist-arrivals-2026',
    'The country''s tourism boom shows no signs of slowing as infrastructure investments pay off and the weak yen continues to attract visitors.',
    '<p>Japan has welcomed a record 40 million international tourists in the first quarter of 2026, surpassing all expectations and cementing its position as Asia''s most popular travel destination.</p>',
    'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=1200',
    '48e0d41d-45d9-497a-b531-e479c193bbbb',
    'admin-user-id',
    'Yuki Tanaka',
    1,
    'published',
    '2026-03-28 14:39:22',
    2731
  ),
  (
    '6614100e-ce79-4fee-9720-988774827c6c',
    'The Rise of Bleisure Travel: How Business Trips Are Becoming Mini-Vacations',
    'bleisure-travel-trend-2026',
    'A new survey reveals that 78% of business travelers now extend their trips for leisure, reshaping how hotels and airlines cater to this growing segment.',
    '<p>The line between business and leisure travel has never been blurrier, with a new Global Business Travel Association survey revealing that 78% of corporate travelers now add personal days to their business trips.</p>',
    'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200',
    '48e0d41d-45d9-497a-b531-e479c193bbbb',
    'admin-user-id',
    'Rachel Green',
    1,
    'published',
    '2026-03-26 02:39:22',
    1197
  ),
  (
    '1abb7404-3b95-490f-997e-ebe3f53e9904',
    'FAA Investigates Near-Miss at JFK After Runway Incursion',
    'faa-jfk-runway-incursion-investigation',
    'Two aircraft came within 300 feet of each other during a runway incursion at New York''s busiest airport, prompting a full investigation.',
    '<p>The Federal Aviation Administration has launched a full investigation into a runway incursion at John F. Kennedy International Airport that brought two aircraft within 300 feet of each other.</p>',
    'https://images.unsplash.com/photo-1556388158-158ea5ccacbd?w=1200',
    '54219abd-a9aa-442e-95a4-98f5f891b27e',
    'admin-user-id',
    'Tom Bradley',
    1,
    'published',
    '2026-03-28 20:39:22',
    3490
  ),
  (
    'd769151d-b8ba-4c49-ac12-fa30c2529868',
    'Turbulence Injures 14 Passengers on Transatlantic Flight',
    'turbulence-injuries-transatlantic-flight',
    'Severe clear-air turbulence struck a London-bound flight over the Atlantic, sending unbuckled passengers into the cabin ceiling.',
    '<p>Fourteen passengers and two crew members were injured when severe clear-air turbulence struck a United Airlines Boeing 787-9 flying from Newark to London Heathrow over the North Atlantic.</p>',
    'https://images.unsplash.com/photo-1464037866556-6812c9d1c72e?w=1200',
    '54219abd-a9aa-442e-95a4-98f5f891b27e',
    'admin-user-id',
    'Catherine Wells',
    1,
    'published',
    '2026-03-26 22:39:22',
    2423
  )
ON DUPLICATE KEY UPDATE `title`=VALUES(`title`), `excerpt`=VALUES(`excerpt`), `content`=VALUES(`content`), `views`=VALUES(`views`);

-- Seed system_settings
INSERT INTO `system_settings` (`setting_key`, `setting_value`, `category`, `description`) VALUES
  ('smtp_host', 'smtp.office365.com', 'smtp', 'SMTP Server Host'),
  ('smtp_port', '587', 'smtp', 'SMTP Server Port'),
  ('smtp_security', 'STARTTLS', 'smtp', 'Security protocol (STARTTLS/TLS)'),
  ('smtp_user', 'hello@travelradar.aero', 'smtp', 'SMTP Username / Authenticated Email'),
  ('smtp_pass', 'L#109420826126uh', 'smtp', 'SMTP Password or App Secret'),
  ('smtp_from_name', 'RadarDesk Editorial Desk', 'smtp', 'Sender display name'),
  ('smtp_notify_approved', 'true', 'smtp', 'Send notification when article is published'),
  ('smtp_notify_rejected', 'true', 'smtp', 'Send notification when revisions requested'),
  ('smtp_notify_comments', 'true', 'smtp', 'Send notification on new editorial comment'),
  ('sso_microsoft_enabled', 'true', 'sso', 'Enable Microsoft 365 / Office 365 SSO Login'),
  ('sso_microsoft_tenant_id', 'common', 'sso', 'Azure Entra Tenant ID (common or organization UUID)'),
  ('sso_microsoft_client_id', 'travelradar-radardesk-msal-app', 'sso', 'Azure Entra App (Client) ID'),
  ('sso_microsoft_allowed_domains', 'travelradar.aero, radardesk.travelradar.aero', 'sso', 'Allowed corporate email domains for SSO'),
  ('sso_microsoft_default_role', 'author', 'sso', 'Default role assigned to verified SSO users'),
  ('portal_name', 'RadarDesk Editorial Portal', 'general', 'Portal Name and Branding Title'),
  ('support_email', 'hello@travelradar.aero', 'general', 'Editorial Support Contact Email'),
  ('require_editor_approval', 'true', 'general', 'Require Editor sign-off before publishing live'),
  ('inline_comments_enabled', 'true', 'general', 'Enable Google Docs-style inline floating comments'),
  ('wp_url', 'https://travelradar.aero', 'wordpress', 'WordPress Live Website URL'),
  ('wp_username', 'radardesk_sync', 'wordpress', 'WordPress Service Account Username'),
  ('wp_email', 'radardesk@travelradar.aero', 'wordpress', 'WordPress Service Account Email'),
  ('wp_password', 'ctKTn1$B2ktx)11qwrQdTL$e', 'wordpress', 'WordPress Service Account Password'),
  ('wp_auto_sync', 'true', 'wordpress', 'Automatically publish live to WordPress upon editorial approval')
ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);

-- ========================================================================
-- Seed Data for Analytics Modules
-- ========================================================================

-- SEO Metrics
INSERT INTO `analytics_seo_metrics` (`id`, `metric_date`, `clicks`, `impressions`, `ctr`, `position`) VALUES
  ('sm-1', 'Oct 05', 3820, 48200, 7.90, 11.80),
  ('sm-2', 'Oct 10', 4120, 52100, 7.90, 11.50),
  ('sm-3', 'Oct 15', 4450, 56900, 7.80, 11.20),
  ('sm-4', 'Oct 20', 4890, 61400, 8.00, 10.90),
  ('sm-5', 'Oct 25', 5310, 67800, 7.80, 10.60),
  ('sm-6', 'Oct 30', 5780, 72500, 8.00, 10.40),
  ('sm-7', 'Nov 03', 6140, 78900, 7.80, 10.20)
ON DUPLICATE KEY UPDATE `clicks`=VALUES(`clicks`);

-- SEO Keywords
INSERT INTO `analytics_seo_keywords` (`id`, `keyword`, `volume`, `position`, `position_change`, `clicks`, `impressions`, `ctr`) VALUES
  ('kw-1', 'boeing 777x flight test status', 18400, 2, 3, 3410, 38200, '8.9%'),
  ('kw-2', 'transatlantic flight severe turbulence', 24600, 1, 4, 4920, 46100, '10.7%'),
  ('kw-3', 'airbus a350 vs boeing 787 efficiency', 12100, 4, 1, 1850, 22800, '8.1%'),
  ('kw-4', 'jfk airport runway incursion faa', 31200, 1, 5, 6100, 58400, '10.4%'),
  ('kw-5', 'british airways club suite reviews', 9800, 3, -1, 1420, 16900, '8.4%'),
  ('kw-6', 'sustainable aviation fuel mandate 2026', 8400, 5, 2, 940, 13200, '7.1%'),
  ('kw-7', 'best airline miles redemption 2026', 15600, 6, 1, 1280, 24500, '5.2%')
ON DUPLICATE KEY UPDATE `position`=VALUES(`position`);

-- Search Engines
INSERT INTO `analytics_search_engines` (`id`, `name`, `share_percent`, `color_hex`) VALUES
  ('se-1', 'Google Search', 83.40, '#4285F4'),
  ('se-2', 'Microsoft Bing', 11.20, '#00809d'),
  ('se-3', 'DuckDuckGo', 3.60, '#de5833'),
  ('se-4', 'Ecosia & Others', 1.80, '#10b981')
ON DUPLICATE KEY UPDATE `share_percent`=VALUES(`share_percent`);

-- Content Word Count & Engagement
INSERT INTO `analytics_content_wordcount` (`id`, `word_range`, `completion_rate`, `dwell_seconds`, `share_rate`) VALUES
  ('wc-1', '< 500w', 82, 110, 3.20),
  ('wc-2', '500-1000w', 74, 215, 5.80),
  ('wc-3', '1000-1500w', 69, 320, 7.40),
  ('wc-4', '1500-2500w', 63, 460, 8.90),
  ('wc-5', '2500w+', 52, 590, 6.10)
ON DUPLICATE KEY UPDATE `completion_rate`=VALUES(`completion_rate`);

-- Content Decay
INSERT INTO `analytics_content_decay` (`id`, `title`, `last_updated`, `current_views`, `peak_views`, `status`) VALUES
  ('cd-1', 'Heathrow Passenger Cap Explained (2025 Retrospective)', '5 months ago', 420, 18400, 'Needs Refresh'),
  ('cd-2', 'A380 Return to Service Tracker by Global Airline', '4 months ago', 890, 24000, 'Needs Refresh'),
  ('cd-3', 'UK Air Passenger Duty Rates & Bandings', '6 months ago', 310, 12500, 'Urgent Update')
ON DUPLICATE KEY UPDATE `current_views`=VALUES(`current_views`);

-- Author Stats
INSERT INTO `analytics_author_stats` (`id`, `name`, `role`, `stories_count`, `total_views`, `avg_completion`, `top_article`) VALUES
  ('as-1', 'Rachel Green', 'Senior Aviation Analyst', 48, 384000, 74, 'Bleisure Travel Trends Reshaping Airlines'),
  ('as-2', 'Tom Bradley', 'Safety & Technical Editor', 36, 412000, 82, 'FAA JFK Runway Incursion Investigation'),
  ('as-3', 'Catherine Wells', 'Fleet & Routes Correspondent', 42, 298000, 69, 'Turbulence Injuries on Transatlantic Flight'),
  ('as-4', 'Marcus Vance', 'Regional Editor - Europe', 28, 194000, 71, 'European Single Sky Mandate Realignment'),
  ('as-5', 'Alex Turner', 'Staff Writer', 31, 178000, 66, 'Boeing 777X Flight Performance Overhaul')
ON DUPLICATE KEY UPDATE `total_views`=VALUES(`total_views`);

-- Technical Audits
INSERT INTO `analytics_technical_audits` (`id`, `health_score`, `grade`, `lcp_seconds`, `inp_ms`, `cls_score`, `ttfb_ms`, `indexed_pages`, `broken_links`, `https_percent`) VALUES
  ('ta-1', 96, 'A', 1.38, 76, 0.018, 210, 1452, 0, 100)
ON DUPLICATE KEY UPDATE `health_score`=VALUES(`health_score`);

-- Competitors
INSERT INTO `analytics_competitors` (`id`, `name`, `share_of_voice`, `breaking_minutes`, `accuracy_score`, `color_hex`) VALUES
  ('comp-1', 'Travel Radar', 26.40, 7.80, 94, '#20a6eb'),
  ('comp-2', 'Simple Flying', 31.80, 9.20, 88, '#f59e0b'),
  ('comp-3', 'FlightGlobal', 17.50, 18.50, 96, '#10b981'),
  ('comp-4', 'Aviation Week', 14.20, 24.00, 98, '#8b5cf6'),
  ('comp-5', 'The Points Guy', 10.10, 14.60, 89, '#ec4899')
ON DUPLICATE KEY UPDATE `share_of_voice`=VALUES(`share_of_voice`);

-- Competitor Gaps
INSERT INTO `analytics_competitor_gaps` (`id`, `keyword`, `travel_radar_rank`, `top_competitor`, `search_volume`, `opportunity`) VALUES
  ('cg-1', 'boeing 777x certification timeline', 2, 'Aviation Week (#1)', 18200, 'High'),
  ('cg-2', 'airbus a321xlr inaugural routes', 1, 'Simple Flying (#3)', 24500, 'Defend'),
  ('cg-3', 'delta one lounge jfk access rules', 5, 'The Points Guy (#1)', 32000, 'Target Gap'),
  ('cg-4', 'rolls royce ultrafan engine test results', 3, 'FlightGlobal (#2)', 9800, 'Medium'),
  ('cg-5', 'qantas project sunrise a350 interior', 2, 'Simple Flying (#1)', 28400, 'High')
ON DUPLICATE KEY UPDATE `travel_radar_rank`=VALUES(`travel_radar_rank`);

-- Competitor Stories
INSERT INTO `analytics_competitor_stories` (`id`, `competitor`, `headline`, `published_ago`, `angle_recommendation`) VALUES
  ('cs-1', 'Simple Flying', 'Lufthansa Group Places Mega Order for 40 Additional Widebody Aircraft', '1 hour ago', 'Cover fleet deployment impact on Munich & Frankfurt hubs with pilot union perspective.'),
  ('cs-2', 'FlightGlobal', 'FAA Issues Emergency Airworthiness Directive on GE9X High-Pressure Turbine', '2 hours ago', 'Lead with safety analysis and impact on Boeing 777-9 delivery timetable.'),
  ('cs-3', 'The Points Guy', 'Virgin Atlantic Flying Club Revamps Dynamic Pricing for Upper Class Redemptions', '3 hours ago', 'Publish valuation math guide showing which routes represent devaluation vs sweet spots.')
ON DUPLICATE KEY UPDATE `headline`=VALUES(`headline`);

-- Conversions Trend
INSERT INTO `analytics_conversions` (`id`, `date_label`, `newsletter`, `affiliate`, `memberships`, `total`) VALUES
  ('conv-1', 'Oct 05', 142, 98, 12, 252),
  ('conv-2', 'Oct 10', 168, 112, 16, 296),
  ('conv-3', 'Oct 15', 185, 124, 19, 328),
  ('conv-4', 'Oct 20', 215, 148, 22, 385),
  ('conv-5', 'Oct 25', 232, 164, 27, 423),
  ('conv-6', 'Oct 30', 260, 185, 31, 476),
  ('conv-7', 'Nov 03', 284, 198, 36, 518)
ON DUPLICATE KEY UPDATE `total`=VALUES(`total`);

-- Converting Articles
INSERT INTO `analytics_converting_articles` (`id`, `title`, `category`, `views`, `conversions`, `cvr`, `goal`, `estimated_value`) VALUES
  ('ca-1', 'Bleisure Travel Trend: How Remote Workers Score Free Airline Upgrades', 'Deals & Points', 48200, 2480, '5.14%', 'Newsletter & Credit Cards', '£3,420'),
  ('ca-2', 'Airbus A350 vs Boeing 787: Complete Fuel Burn & Range Guide', 'Aviation Industry', 38500, 1890, '4.90%', 'Executive Briefing Subscriptions', '£2,950'),
  ('ca-3', 'British Airways Club World vs Club Suite: Route-by-Route Breakdown', 'Reviews', 29400, 1640, '5.57%', 'Flight Partner Bookings', '£2,680'),
  ('ca-4', 'Top 7 Secret Airline Miles Sweet Spots for Transatlantic Travel in 2026', 'Deals & Points', 34100, 1780, '5.21%', 'Loyalty Affiliate Clicks', '£2,340')
ON DUPLICATE KEY UPDATE `views`=VALUES(`views`);



