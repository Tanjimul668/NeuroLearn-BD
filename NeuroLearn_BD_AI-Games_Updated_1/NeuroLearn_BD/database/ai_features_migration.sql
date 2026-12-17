USE neurolearn_bd;

-- AI + gamification extension migration
ALTER TABLE children ADD COLUMN IF NOT EXISTS points INT NOT NULL DEFAULT 0;
ALTER TABLE children ADD COLUMN IF NOT EXISTS rank_position TINYINT NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS ai_stories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  child_id INT NOT NULL,
  unlock_milestone INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  story_content TEXT NOT NULL,
  lesson TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_child_story_milestone (child_id, unlock_milestone),
  CONSTRAINT fk_ai_stories_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ai_character_facts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  child_id INT NOT NULL,
  character_name VARCHAR(80) NOT NULL DEFAULT 'Mimi',
  fact TEXT NOT NULL,
  topic VARCHAR(120),
  question TEXT,
  fact_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_child_fact_date (child_id, fact_date),
  CONSTRAINT fk_ai_facts_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS multiplayer_rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_code VARCHAR(12) NOT NULL UNIQUE,
  host_child_id INT NOT NULL,
  category_id INT NULL,
  status ENUM('waiting','active','completed') NOT NULL DEFAULT 'waiting',
  max_players TINYINT NOT NULL DEFAULT 6,
  started_at DATETIME NULL,
  finished_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rooms_host FOREIGN KEY (host_child_id) REFERENCES children(id) ON DELETE CASCADE,
  CONSTRAINT fk_rooms_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS multiplayer_players (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_id INT NOT NULL,
  child_id INT NOT NULL,
  status ENUM('joined','submitted','winner') NOT NULL DEFAULT 'joined',
  started_at DATETIME NULL,
  completed_at DATETIME NULL,
  elapsed_ms INT NULL,
  correct_answers INT NOT NULL DEFAULT 0,
  bonus_points INT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_room_child (room_id, child_id),
  CONSTRAINT fk_mp_player_room FOREIGN KEY (room_id) REFERENCES multiplayer_rooms(id) ON DELETE CASCADE,
  CONSTRAINT fk_mp_player_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS multiplayer_questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  room_id INT NOT NULL,
  question_order TINYINT NOT NULL,
  prompt TEXT NOT NULL,
  options_json JSON NOT NULL,
  correct_answer VARCHAR(255) NOT NULL,
  UNIQUE KEY uq_room_question_order (room_id, question_order),
  CONSTRAINT fk_mp_question_room FOREIGN KEY (room_id) REFERENCES multiplayer_rooms(id) ON DELETE CASCADE
);
