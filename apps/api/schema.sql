-- CONA — Culinary Optimization & Nutrition Analysis
-- MySQL 8.x schema
-- All DATETIME columns store UTC. Server timezone must be UTC.

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- ─── Users & Auth ───────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  google_sub    VARCHAR(128)  NOT NULL,
  email         VARCHAR(255)  NOT NULL,
  name          VARCHAR(255)  NOT NULL,
  picture       VARCHAR(512)  NULL,
  role          ENUM('user','admin','moderator') NOT NULL DEFAULT 'user',
  created_at    DATETIME      NOT NULL DEFAULT (UTC_TIMESTAMP()),
  updated_at    DATETIME      NOT NULL DEFAULT (UTC_TIMESTAMP()) ON UPDATE (UTC_TIMESTAMP()),
  PRIMARY KEY (id),
  UNIQUE KEY uq_google_sub (google_sub),
  UNIQUE KEY uq_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id            INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  user_id       INT UNSIGNED  NOT NULL,
  token_hash    VARCHAR(256)  NOT NULL,
  expires_at    DATETIME      NOT NULL,
  used_at       DATETIME      NULL,
  created_at    DATETIME      NOT NULL DEFAULT (UTC_TIMESTAMP()),
  PRIMARY KEY (id),
  UNIQUE KEY uq_token_hash (token_hash),
  INDEX idx_user_id (user_id),
  CONSTRAINT fk_rt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Health Profiles ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS health_profiles (
  id                    INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  user_id               INT UNSIGNED  NOT NULL,
  dietary_style         VARCHAR(64)   NOT NULL DEFAULT 'omnivore',
  health_goals          JSON          NOT NULL DEFAULT (JSON_ARRAY()),
  allergies             JSON          NOT NULL DEFAULT (JSON_ARRAY()),
  disliked_ingredients  JSON          NOT NULL DEFAULT (JSON_ARRAY()),
  region                ENUM('us','in','uk','other') NOT NULL DEFAULT 'us',
  is_complete           TINYINT(1)    NOT NULL DEFAULT 0,
  created_at            DATETIME      NOT NULL DEFAULT (UTC_TIMESTAMP()),
  updated_at            DATETIME      NOT NULL DEFAULT (UTC_TIMESTAMP()) ON UPDATE (UTC_TIMESTAMP()),
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_id (user_id),
  CONSTRAINT fk_hp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Ingredients ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS ingredients (
  id                VARCHAR(64)   NOT NULL,
  name              VARCHAR(255)  NOT NULL,
  category          VARCHAR(128)  NOT NULL,
  common_forms      JSON          NOT NULL DEFAULT (JSON_ARRAY()),
  thumbnail_url     VARCHAR(512)  NULL,
  source            ENUM('usda','open_food_facts','custom') NOT NULL DEFAULT 'usda',
  external_id       VARCHAR(128)  NULL,
  fetched_at        DATETIME      NOT NULL DEFAULT (UTC_TIMESTAMP()),
  PRIMARY KEY (id),
  FULLTEXT INDEX ft_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS nutritional_data (
  id                INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  ingredient_id     VARCHAR(64)   NOT NULL,
  form              VARCHAR(32)   NOT NULL DEFAULT 'raw',
  calories_per_100g DECIMAL(8,2)  NOT NULL,
  protein_g         DECIMAL(8,2)  NOT NULL,
  carbs_g           DECIMAL(8,2)  NOT NULL,
  fats_g            DECIMAL(8,2)  NOT NULL,
  fiber_g           DECIMAL(8,2)  NOT NULL DEFAULT 0,
  sugar_g           DECIMAL(8,2)  NOT NULL DEFAULT 0,
  micros            JSON          NOT NULL DEFAULT (JSON_OBJECT()),
  glycemic_index    SMALLINT      NULL,
  bioavailability   TINYINT       NOT NULL DEFAULT 3,
  anti_nutrients    JSON          NOT NULL DEFAULT (JSON_ARRAY()),
  cooking_impacts   JSON          NOT NULL DEFAULT (JSON_OBJECT()),
  updated_at        DATETIME      NOT NULL DEFAULT (UTC_TIMESTAMP()) ON UPDATE (UTC_TIMESTAMP()),
  PRIMARY KEY (id),
  UNIQUE KEY uq_ingredient_form (ingredient_id, form),
  INDEX idx_ingredient_id (ingredient_id),
  CONSTRAINT fk_nd_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Pantry ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS pantry_items (
  id              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  user_id         INT UNSIGNED  NOT NULL,
  ingredient_id   VARCHAR(64)   NOT NULL,
  quantity        DECIMAL(10,2) NOT NULL,
  unit            VARCHAR(32)   NOT NULL,
  form            VARCHAR(32)   NOT NULL DEFAULT 'raw',
  running_low     TINYINT(1)    NOT NULL DEFAULT 0,
  added_at        DATETIME      NOT NULL DEFAULT (UTC_TIMESTAMP()),
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_ingredient (user_id, ingredient_id),
  INDEX idx_user_id (user_id),
  CONSTRAINT fk_pi_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_pi_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Recipes ─────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS recipes (
  id                      INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  title                   VARCHAR(255)  NOT NULL,
  description             TEXT          NOT NULL,
  image_url               VARCHAR(512)  NULL,
  prep_time_minutes       SMALLINT      NOT NULL DEFAULT 0,
  cook_time_minutes       SMALLINT      NOT NULL DEFAULT 0,
  servings                TINYINT       NOT NULL DEFAULT 2,
  difficulty              ENUM('easy','moderate','advanced') NOT NULL DEFAULT 'easy',
  cuisine_type            VARCHAR(128)  NOT NULL DEFAULT 'international',
  dietary_compatibility   JSON          NOT NULL DEFAULT (JSON_ARRAY()),
  allergen_profile        JSON          NOT NULL DEFAULT (JSON_ARRAY()),
  ingredients             JSON          NOT NULL DEFAULT (JSON_ARRAY()),
  instructions            JSON          NOT NULL DEFAULT (JSON_ARRAY()),
  tags                    JSON          NOT NULL DEFAULT (JSON_ARRAY()),
  nutrition_vector        JSON          NOT NULL DEFAULT (JSON_OBJECT()),
  source                  ENUM('curated','generated','community') NOT NULL DEFAULT 'curated',
  created_at              DATETIME      NOT NULL DEFAULT (UTC_TIMESTAMP()),
  PRIMARY KEY (id),
  FULLTEXT INDEX ft_title (title)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS saved_recipes (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED  NOT NULL,
  recipe_id   INT UNSIGNED  NOT NULL,
  cooked_at   DATETIME      NULL,
  notes       TEXT          NULL,
  saved_at    DATETIME      NOT NULL DEFAULT (UTC_TIMESTAMP()),
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_recipe (user_id, recipe_id),
  INDEX idx_user_id (user_id),
  INDEX idx_recipe_id (recipe_id),
  CONSTRAINT fk_sr_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_sr_recipe FOREIGN KEY (recipe_id) REFERENCES recipes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Meal Plans ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS meal_plans (
  id                INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  user_id           INT UNSIGNED  NOT NULL,
  household_id      INT UNSIGNED  NULL,
  week_start_date   DATE          NOT NULL,
  created_at        DATETIME      NOT NULL DEFAULT (UTC_TIMESTAMP()),
  PRIMARY KEY (id),
  INDEX idx_user_week (user_id, week_start_date),
  CONSTRAINT fk_mp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS meal_plan_entries (
  id              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  meal_plan_id    INT UNSIGNED  NOT NULL,
  recipe_id       INT UNSIGNED  NOT NULL,
  meal_date       DATE          NOT NULL,
  meal_type       ENUM('breakfast','lunch','dinner','snack') NOT NULL,
  servings        TINYINT       NOT NULL DEFAULT 1,
  PRIMARY KEY (id),
  INDEX idx_meal_plan_id (meal_plan_id),
  CONSTRAINT fk_mpe_plan FOREIGN KEY (meal_plan_id) REFERENCES meal_plans(id) ON DELETE CASCADE,
  CONSTRAINT fk_mpe_recipe FOREIGN KEY (recipe_id) REFERENCES recipes(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Households ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS households (
  id          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  owner_id    INT UNSIGNED  NOT NULL,
  name        VARCHAR(255)  NOT NULL,
  created_at  DATETIME      NOT NULL DEFAULT (UTC_TIMESTAMP()),
  PRIMARY KEY (id),
  INDEX idx_owner_id (owner_id),
  CONSTRAINT fk_h_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS household_members (
  id              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  household_id    INT UNSIGNED  NOT NULL,
  name            VARCHAR(255)  NOT NULL,
  dietary_style   VARCHAR(64)   NOT NULL DEFAULT 'omnivore',
  allergies       JSON          NOT NULL DEFAULT (JSON_ARRAY()),
  health_goals    JSON          NOT NULL DEFAULT (JSON_ARRAY()),
  created_at      DATETIME      NOT NULL DEFAULT (UTC_TIMESTAMP()),
  PRIMARY KEY (id),
  INDEX idx_household_id (household_id),
  CONSTRAINT fk_hm_household FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Post-meal Reflections ───────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS meal_reflections (
  id              INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  user_id         INT UNSIGNED  NOT NULL,
  recipe_id       INT UNSIGNED  NOT NULL,
  energy_level    TINYINT       NULL COMMENT '1-5',
  satiety         TINYINT       NULL COMMENT '1-5',
  digestion       TINYINT       NULL COMMENT '1-5',
  mood            TINYINT       NULL COMMENT '1-5',
  notes           TEXT          NULL,
  created_at      DATETIME      NOT NULL DEFAULT (UTC_TIMESTAMP()),
  PRIMARY KEY (id),
  INDEX idx_user_id (user_id),
  INDEX idx_recipe_id (recipe_id),
  CONSTRAINT fk_mr_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_mr_recipe FOREIGN KEY (recipe_id) REFERENCES recipes(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── Analytics (de-identified, separate identifier) ─────────────────────────

CREATE TABLE IF NOT EXISTS analytics_events (
  id                INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  analytics_id      VARCHAR(64)   NOT NULL COMMENT 'Rotating identifier, never user_id',
  event_type        VARCHAR(128)  NOT NULL,
  age_band          VARCHAR(16)   NULL COMMENT 'Coarse: 18-24, 25-34, etc.',
  region_coarse     VARCHAR(8)    NULL COMMENT 'us/in/uk/other only',
  dietary_cohort    VARCHAR(64)   NULL,
  device_class      VARCHAR(32)   NULL,
  event_data        JSON          NOT NULL DEFAULT (JSON_OBJECT()),
  created_at        DATETIME      NOT NULL DEFAULT (UTC_TIMESTAMP()),
  PRIMARY KEY (id),
  INDEX idx_analytics_id (analytics_id),
  INDEX idx_event_type (event_type),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
