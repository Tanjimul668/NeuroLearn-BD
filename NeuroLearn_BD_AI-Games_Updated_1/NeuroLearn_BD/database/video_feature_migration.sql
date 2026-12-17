USE neurolearn_bd;

-- AI VIDEO LEARNING ADVENTURE (Gemini narration/questions + one curated,
-- self-hosted video per category). This feature does NOT introduce a new
-- child-age or level system — it reads age_group_code / current_level_id
-- straight off the existing `children` table (see getChildProfile() in
-- neurolearnService.js) and reads weak areas from the existing `progress`
-- table. It reuses the existing `children.points`, `total_stars`,
-- `total_coins` columns for rewards (same convention as
-- aiGamificationService.js) — no second scoring system.
-- Safe to run after the rest of this file (idempotent, like everything above).
-- ============================================================================

-- One cached AI-generated lesson (Nero's narration + questions + fun fact) per
-- (category, age group, level, learning objective) combination. Reused across
-- every child who matches that exact combination instead of calling Gemini
-- again for every child/every view.
CREATE TABLE IF NOT EXISTS ai_video_lessons (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  age_group_code VARCHAR(10) NOT NULL,
  level_id INT NULL,
  learning_objective VARCHAR(255) NOT NULL,
  weak_concepts VARCHAR(500),
  title VARCHAR(200) NOT NULL,
  plan_json LONGTEXT NOT NULL,
  questions_json LONGTEXT,
  fun_facts_json LONGTEXT,
  generation_status ENUM('pending', 'generating_plan', 'generating_scenes', 'ready', 'failed') NOT NULL DEFAULT 'pending',
  generation_error TEXT,
  generation_error_code VARCHAR(40) NULL,
  total_scenes INT NOT NULL DEFAULT 0,
  scenes_ready INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ai_video_lessons_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
  CONSTRAINT fk_ai_video_lessons_level FOREIGN KEY (level_id) REFERENCES learning_levels(id) ON DELETE SET NULL,
  UNIQUE KEY uq_ai_video_lesson_combo (category_id, age_group_code, level_id, learning_objective)
);

-- One row per video "scene" (in this project there is always exactly 1 —
-- the single curated video for that category — but the table stays
-- per-scene so a multi-clip lesson could be added later without a schema change).
CREATE TABLE IF NOT EXISTS ai_video_lesson_scenes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  lesson_id INT NOT NULL,
  scene_number INT NOT NULL,
  scene_type VARCHAR(40) NOT NULL DEFAULT 'story',
  narration TEXT,
  character_dialogue TEXT,
  visual_prompt TEXT,
  duration_seconds INT NOT NULL DEFAULT 8,
  video_url VARCHAR(500),
  veo_operation_name VARCHAR(255),
  status ENUM('pending', 'generating', 'ready', 'failed') NOT NULL DEFAULT 'pending',
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_lesson_scene_number (lesson_id, scene_number),
  CONSTRAINT fk_scenes_lesson FOREIGN KEY (lesson_id) REFERENCES ai_video_lessons(id) ON DELETE CASCADE
);

-- Per-child progress through one lesson (resume support + video points/score
-- tracking). Mirrors the column naming of `learning_sessions` (quizzes) so
-- the two are easy to reason about together, but stays a separate table
-- because a video lesson is a different activity shape.
CREATE TABLE IF NOT EXISTS child_video_progress (
  id INT AUTO_INCREMENT PRIMARY KEY,
  child_id INT NOT NULL,
  lesson_id INT NOT NULL,
  current_scene INT NOT NULL DEFAULT 1,
  watched_duration_seconds INT NOT NULL DEFAULT 0,
  completion_percent INT NOT NULL DEFAULT 0,
  status ENUM('in_progress', 'completed', 'abandoned') NOT NULL DEFAULT 'in_progress',
  questions_attempted INT NOT NULL DEFAULT 0,
  correct_answers INT NOT NULL DEFAULT 0,
  score_percent INT NOT NULL DEFAULT 0,
  points_earned INT NOT NULL DEFAULT 0,
  started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_child_lesson (child_id, lesson_id),
  CONSTRAINT fk_video_progress_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE,
  CONSTRAINT fk_video_progress_lesson FOREIGN KEY (lesson_id) REFERENCES ai_video_lessons(id) ON DELETE CASCADE
);
