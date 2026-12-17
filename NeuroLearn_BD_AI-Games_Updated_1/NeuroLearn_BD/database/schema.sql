CREATE DATABASE IF NOT EXISTS neurolearn_bd;
USE neurolearn_bd;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(191) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  password_salt VARCHAR(255) NOT NULL,
  role ENUM('Parent', 'Teacher', 'Admin') NOT NULL DEFAULT 'Parent',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS learning_levels (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  label VARCHAR(100) NOT NULL,
  min_age INT NOT NULL,
  max_age INT NOT NULL,
  description VARCHAR(255),
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(80) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  description TEXT,
  icon VARCHAR(80),
  age_group_code VARCHAR(10) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS children (
  id INT AUTO_INCREMENT PRIMARY KEY,
  parent_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  date_of_birth DATE NOT NULL,
  age INT NOT NULL,
  age_group_code VARCHAR(10) NOT NULL,
  gender VARCHAR(50),
  preferred_language VARCHAR(50) NOT NULL DEFAULT 'English',
  learning_interests TEXT,
  current_level_id INT NULL,
  total_stars INT NOT NULL DEFAULT 0,
  total_coins INT NOT NULL DEFAULT 0,
  learning_streak INT NOT NULL DEFAULT 0,
  completed_lessons INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_children_parent FOREIGN KEY (parent_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_children_level FOREIGN KEY (current_level_id) REFERENCES learning_levels(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  level_id INT NOT NULL,
  question_text TEXT NOT NULL,
  question_image VARCHAR(500),
  question_audio VARCHAR(500),
  explanation TEXT,
  difficulty ENUM('easy', 'medium', 'hard') NOT NULL DEFAULT 'easy',
  language VARCHAR(50) NOT NULL DEFAULT 'English',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_questions_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
  CONSTRAINT fk_questions_level FOREIGN KEY (level_id) REFERENCES learning_levels(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS question_options (
  id INT AUTO_INCREMENT PRIMARY KEY,
  question_id INT NOT NULL,
  option_text VARCHAR(255) NOT NULL,
  option_image VARCHAR(500),
  is_correct TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_question_options_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
  UNIQUE KEY uq_question_option_seed (question_id, sort_order)
);

CREATE TABLE IF NOT EXISTS learning_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  child_id INT NOT NULL,
  category_id INT NOT NULL,
  level_id INT NULL,
  total_questions INT NOT NULL DEFAULT 5,
  correct_answers INT NOT NULL DEFAULT 0,
  wrong_answers INT NOT NULL DEFAULT 0,
  score_percent INT NOT NULL DEFAULT 0,
  status ENUM('In Progress', 'Completed', 'Abandoned') NOT NULL DEFAULT 'In Progress',
  started_at DATETIME NOT NULL,
  completed_at DATETIME NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  -- Persists the "only one parent-dashboard alert per session" guard so it survives server
  -- restarts (see database/parent_alert_fix_migration.sql for the full explanation).
  parent_alert_logged TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT fk_sessions_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE,
  CONSTRAINT fk_sessions_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
  CONSTRAINT fk_sessions_level FOREIGN KEY (level_id) REFERENCES learning_levels(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS answers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  session_id INT NOT NULL,
  question_id INT NOT NULL,
  selected_option_id INT NOT NULL,
  is_correct TINYINT(1) NOT NULL DEFAULT 0,
  response_time_ms INT NULL,
  answered_at DATETIME NOT NULL,
  CONSTRAINT fk_answers_session FOREIGN KEY (session_id) REFERENCES learning_sessions(id) ON DELETE CASCADE,
  CONSTRAINT fk_answers_question FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE,
  CONSTRAINT fk_answers_option FOREIGN KEY (selected_option_id) REFERENCES question_options(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS progress (
  id INT AUTO_INCREMENT PRIMARY KEY,
  child_id INT NOT NULL,
  category_id INT NOT NULL,
  total_attempted INT NOT NULL DEFAULT 0,
  correct_answers INT NOT NULL DEFAULT 0,
  wrong_answers INT NOT NULL DEFAULT 0,
  average_score INT NOT NULL DEFAULT 0,
  mastery_level VARCHAR(50) NOT NULL DEFAULT 'Practice',
  repeated_mistakes INT NOT NULL DEFAULT 0,
  last_practiced_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_progress_child_category (child_id, category_id),
  CONSTRAINT fk_progress_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE,
  CONSTRAINT fk_progress_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS rewards (
  id INT AUTO_INCREMENT PRIMARY KEY,
  reward_type VARCHAR(50) NOT NULL,
  title VARCHAR(120) NOT NULL,
  description TEXT,
  condition_type VARCHAR(80),
  condition_value VARCHAR(80),
  stars INT NOT NULL DEFAULT 0,
  coins INT NOT NULL DEFAULT 0,
  badge_code VARCHAR(80),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS badges (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(80) NOT NULL UNIQUE,
  title VARCHAR(120) NOT NULL,
  description TEXT,
  icon VARCHAR(80),
  reward_stars INT NOT NULL DEFAULT 0,
  reward_coins INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS child_badges (
  id INT AUTO_INCREMENT PRIMARY KEY,
  child_id INT NOT NULL,
  badge_id INT NOT NULL,
  earned_at DATETIME NOT NULL,
  UNIQUE KEY uq_child_badge (child_id, badge_id),
  CONSTRAINT fk_child_badges_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE,
  CONSTRAINT fk_child_badges_badge FOREIGN KEY (badge_id) REFERENCES badges(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS learning_activities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT,
  age_group_code VARCHAR(10) NOT NULL,
  difficulty ENUM('easy', 'medium', 'hard') NOT NULL DEFAULT 'easy',
  content_type VARCHAR(50) NOT NULL DEFAULT 'activity',
  language VARCHAR(50) NOT NULL DEFAULT 'English',
  resource_url VARCHAR(500),
  points INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_activities_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS parent_alerts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  child_id INT NOT NULL,
  alert_type VARCHAR(80) NOT NULL,
  severity ENUM('low', 'medium', 'high') NOT NULL DEFAULT 'low',
  message TEXT NOT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_parent_alerts_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE
);

-- Logs every coin-shop redemption so the parent can see what real-world reward they now owe
-- the child, and so the same coins can't accidentally be spent twice (coins are deducted from
-- children.total_coins at the moment of redemption). Star milestones need no table at all -
-- they're just a threshold check against children.total_stars.
CREATE TABLE IF NOT EXISTS reward_redemptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  child_id INT NOT NULL,
  item_code VARCHAR(80) NOT NULL,
  item_title VARCHAR(160) NOT NULL,
  cost_coins INT NOT NULL,
  redeemed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reward_redemptions_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE
);

INSERT INTO learning_levels (code, label, min_age, max_age, description, sort_order)
SELECT '2-3', 'Age Group 1', 2, 3, 'Picture naming, sounds, matching, and very simple recognition.', 1
WHERE NOT EXISTS (SELECT 1 FROM learning_levels WHERE code = '2-3');

INSERT INTO learning_levels (code, label, min_age, max_age, description, sort_order)
SELECT '3-5', 'Age Group 2', 3, 5, 'Colors, shapes, counting, memory, and matching practice.', 2
WHERE NOT EXISTS (SELECT 1 FROM learning_levels WHERE code = '3-5');

INSERT INTO learning_levels (code, label, min_age, max_age, description, sort_order)
SELECT '5-8', 'Age Group 3', 5, 8, 'Math, vocabulary, Bangla learning, and general knowledge.', 3
WHERE NOT EXISTS (SELECT 1 FROM learning_levels WHERE code = '5-8');

INSERT INTO users (name, email, password_hash, password_salt, role)
SELECT 'Admin User', 'admin@neurolearnbd.com', 'a763f883d72ad10f866631489743bfad03a77b9b064797b32a9dfcf187e257a7caa50d438244c4a93b213d14d8e76b353b803215fdd10d30fcea0f402da73d75', 'admin-salt', 'Admin'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'admin@neurolearnbd.com');

INSERT INTO users (name, email, password_hash, password_salt, role)
SELECT 'Teacher User', 'teacher@neurolearnbd.com', 'c8c0ff3774d27b5ad020e2d9c87aac302ceb8da4344a179b174b973262bf296e8d9f7b04168f91551a3044ed8361d8f61a73ac8437a698264e38ca5f861c497e', 'teacher-salt', 'Teacher'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'teacher@neurolearnbd.com');

INSERT INTO users (name, email, password_hash, password_salt, role)
SELECT 'Parent User', 'parent@neurolearnbd.com', '3ae2d0be896b6e3982d87009672c76f716f037a838a200c5fa710ab019a112dda54416f455e0b9ecb80ac6a1088e3f9f6ebeb993d632497fc70f532dc1872f7d', 'parent-salt', 'Parent'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = 'parent@neurolearnbd.com');

INSERT INTO children (parent_id, name, date_of_birth, age, age_group_code, preferred_language, learning_interests, current_level_id)
SELECT u.id, 'Ayan', '2018-06-12', 7, '5-8', 'Bangla', 'Bangla words, math, and Bangladesh facts', l.id
FROM users u
JOIN learning_levels l ON l.code = '5-8'
WHERE u.email = 'parent@neurolearnbd.com'
  AND NOT EXISTS (SELECT 1 FROM children c WHERE c.name = 'Ayan' AND c.parent_id = u.id);

INSERT INTO children (parent_id, name, date_of_birth, age, age_group_code, preferred_language, learning_interests, current_level_id)
SELECT u.id, 'Maya', '2019-09-05', 6, '5-8', 'English', 'Addition, subtraction, and shapes', l.id
FROM users u
JOIN learning_levels l ON l.code = '5-8'
WHERE u.email = 'parent@neurolearnbd.com'
  AND NOT EXISTS (SELECT 1 FROM children c WHERE c.name = 'Maya' AND c.parent_id = u.id);

INSERT INTO categories (code, name, description, icon, age_group_code, sort_order)
SELECT 'fruits', 'Fruits', 'Fruit recognition for the youngest learners.', 'apple', '2-3', 1
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'fruits');

INSERT INTO categories (code, name, description, icon, age_group_code, sort_order)
SELECT 'animals', 'Animals', 'Common animals and their names.', 'paw', '2-3', 2
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'animals');

INSERT INTO categories (code, name, description, icon, age_group_code, sort_order)
SELECT 'body-parts', 'Body Parts', 'Head, eyes, nose, and other simple body parts.', 'face-smile', '2-3', 3
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'body-parts');

INSERT INTO categories (code, name, description, icon, age_group_code, sort_order)
SELECT 'colors', 'Colors', 'Primary and common colors.', 'palette', '3-5', 4
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'colors');

INSERT INTO categories (code, name, description, icon, age_group_code, sort_order)
SELECT 'shapes', 'Shapes', 'Basic geometric shapes.', 'shapes', '3-5', 5
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'shapes');

INSERT INTO categories (code, name, description, icon, age_group_code, sort_order)
SELECT 'counting', 'Counting', 'Number recognition and small counting tasks.', 'hashtag', '3-5', 6
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'counting');

INSERT INTO categories (code, name, description, icon, age_group_code, sort_order)
SELECT 'addition', 'Addition', 'Simple arithmetic practice.', 'calculator', '5-8', 7
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'addition');

INSERT INTO categories (code, name, description, icon, age_group_code, sort_order)
SELECT 'subtraction', 'Subtraction', 'Beginner subtraction practice.', 'minus', '5-8', 8
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'subtraction');

INSERT INTO categories (code, name, description, icon, age_group_code, sort_order)
SELECT 'bangla-vocab', 'Bangla Vocabulary', 'Bangla letters and words.', 'bangla', '5-8', 9
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'bangla-vocab');

INSERT INTO categories (code, name, description, icon, age_group_code, sort_order)
SELECT 'gk-bd', 'Bangladesh Facts', 'Country facts and national symbols.', 'flag', '5-8', 10
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'gk-bd');

INSERT INTO categories (code, name, description, icon, age_group_code, sort_order)
SELECT 'science-basic', 'Basic Science', 'Simple science awareness questions.', 'flask', '5-8', 11
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'science-basic');

INSERT INTO categories (code, name, description, icon, age_group_code, sort_order)
SELECT 'english-vocab', 'English Vocabulary', 'Simple word recognition and opposites.', 'book-open', '5-8', 12
WHERE NOT EXISTS (SELECT 1 FROM categories WHERE code = 'english-vocab');

INSERT INTO badges (code, title, description, icon, reward_stars, reward_coins)
SELECT 'learning-star', 'Learning Star', 'Earned when a child performs well in a session.', 'star', 10, 20
WHERE NOT EXISTS (SELECT 1 FROM badges WHERE code = 'learning-star');

INSERT INTO badges (code, title, description, icon, reward_stars, reward_coins)
SELECT 'perfect-learner', 'Perfect Learner', 'Earned for a perfect score.', 'sparkles', 15, 30
WHERE NOT EXISTS (SELECT 1 FROM badges WHERE code = 'perfect-learner');

INSERT INTO badges (code, title, description, icon, reward_stars, reward_coins)
SELECT 'streak-builder', 'Streak Builder', 'Earned after three strong practice days.', 'flame', 12, 25
WHERE NOT EXISTS (SELECT 1 FROM badges WHERE code = 'streak-builder');

INSERT INTO badges (code, title, description, icon, reward_stars, reward_coins)
SELECT 'math-explorer', 'Math Explorer', 'Earned for strong math practice.', 'calculator', 12, 25
WHERE NOT EXISTS (SELECT 1 FROM badges WHERE code = 'math-explorer');

INSERT INTO rewards (reward_type, title, description, condition_type, condition_value, stars, coins, badge_code)
SELECT 'session', '5 Correct Answers', 'A small reward for answering many questions correctly.', 'correct_answers', '5', 10, 0, NULL
WHERE NOT EXISTS (SELECT 1 FROM rewards WHERE title = '5 Correct Answers');

INSERT INTO rewards (reward_type, title, description, condition_type, condition_value, stars, coins, badge_code)
SELECT 'lesson', 'Complete a Lesson', 'Finish a full lesson to earn coins.', 'lesson_complete', '1', 0, 20, NULL
WHERE NOT EXISTS (SELECT 1 FROM rewards WHERE title = 'Complete a Lesson');

INSERT INTO rewards (reward_type, title, description, condition_type, condition_value, stars, coins, badge_code)
SELECT 'badge', 'Learning Star Badge', 'Practice regularly to unlock this badge.', 'streak', '3', 12, 25, 'streak-builder'
WHERE NOT EXISTS (SELECT 1 FROM rewards WHERE title = 'Learning Star Badge');

INSERT INTO learning_activities (category_id, title, description, age_group_code, difficulty, content_type, language, resource_url, points)
SELECT c.id, 'Picture Pointing', 'Tap the correct picture after hearing the name.', '2-3', 'easy', 'activity', 'English', NULL, 5
FROM categories c WHERE c.code = 'fruits'
AND NOT EXISTS (SELECT 1 FROM learning_activities a WHERE a.title = 'Picture Pointing');

INSERT INTO learning_activities (category_id, title, description, age_group_code, difficulty, content_type, language, resource_url, points)
SELECT c.id, 'Color Match', 'Match the color with the correct object.', '3-5', 'easy', 'activity', 'English', NULL, 5
FROM categories c WHERE c.code = 'colors'
AND NOT EXISTS (SELECT 1 FROM learning_activities a WHERE a.title = 'Color Match');

INSERT INTO learning_activities (category_id, title, description, age_group_code, difficulty, content_type, language, resource_url, points)
SELECT c.id, 'Bangla Words', 'Read the Bangla word and select the matching object.', '5-8', 'medium', 'activity', 'Bangla', NULL, 10
FROM categories c WHERE c.code = 'bangla-vocab'
AND NOT EXISTS (SELECT 1 FROM learning_activities a WHERE a.title = 'Bangla Words');

INSERT INTO learning_activities (category_id, title, description, age_group_code, difficulty, content_type, language, resource_url, points)
SELECT c.id, 'Bangladesh Facts', 'Learn a simple national fact through a short question.', '5-8', 'medium', 'activity', 'English', NULL, 10
FROM categories c WHERE c.code = 'gk-bd'
AND NOT EXISTS (SELECT 1 FROM learning_activities a WHERE a.title = 'Bangladesh Facts');

INSERT INTO questions (category_id, level_id, question_text, question_image, question_audio, explanation, difficulty, language, is_active)
SELECT c.id, l.id, 'What is this fruit?', NULL, NULL, 'This is a very common fruit for young children to recognize.', 'easy', 'English', 1
FROM categories c JOIN learning_levels l ON l.code = '2-3'
WHERE c.code = 'fruits'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.question_text = 'What is this fruit?');

INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Apple', NULL, 1, 1 FROM questions q WHERE q.question_text = 'What is this fruit?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Ball', NULL, 0, 2 FROM questions q WHERE q.question_text = 'What is this fruit?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Cat', NULL, 0, 3 FROM questions q WHERE q.question_text = 'What is this fruit?' LIMIT 1;

INSERT INTO questions (category_id, level_id, question_text, question_image, question_audio, explanation, difficulty, language, is_active)
SELECT c.id, l.id, 'Which animal says meow?', NULL, NULL, 'Cat is a familiar animal for early recognition.', 'easy', 'English', 1
FROM categories c JOIN learning_levels l ON l.code = '2-3'
WHERE c.code = 'animals'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.question_text = 'Which animal says meow?');

INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Cat', NULL, 1, 1 FROM questions q WHERE q.question_text = 'Which animal says meow?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Bird', NULL, 0, 2 FROM questions q WHERE q.question_text = 'Which animal says meow?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Fish', NULL, 0, 3 FROM questions q WHERE q.question_text = 'Which animal says meow?' LIMIT 1;

INSERT INTO questions (category_id, level_id, question_text, question_image, question_audio, explanation, difficulty, language, is_active)
SELECT c.id, l.id, 'Which body part do we use to see?', NULL, NULL, 'This helps children connect the body part with its function.', 'easy', 'English', 1
FROM categories c JOIN learning_levels l ON l.code = '2-3'
WHERE c.code = 'body-parts'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.question_text = 'Which body part do we use to see?');

INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Eyes', NULL, 1, 1 FROM questions q WHERE q.question_text = 'Which body part do we use to see?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Nose', NULL, 0, 2 FROM questions q WHERE q.question_text = 'Which body part do we use to see?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Hand', NULL, 0, 3 FROM questions q WHERE q.question_text = 'Which body part do we use to see?' LIMIT 1;

INSERT INTO questions (category_id, level_id, question_text, question_image, question_audio, explanation, difficulty, language, is_active)
SELECT c.id, l.id, 'What color is the sky?', NULL, NULL, 'This is a basic color recognition question.', 'easy', 'English', 1
FROM categories c JOIN learning_levels l ON l.code = '3-5'
WHERE c.code = 'colors'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.question_text = 'What color is the sky?');

INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Blue', NULL, 1, 1 FROM questions q WHERE q.question_text = 'What color is the sky?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Green', NULL, 0, 2 FROM questions q WHERE q.question_text = 'What color is the sky?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Pink', NULL, 0, 3 FROM questions q WHERE q.question_text = 'What color is the sky?' LIMIT 1;

INSERT INTO questions (category_id, level_id, question_text, question_image, question_audio, explanation, difficulty, language, is_active)
SELECT c.id, l.id, 'How many fingers are on one hand?', NULL, NULL, 'Counting small numbers is an important early skill.', 'easy', 'English', 1
FROM categories c JOIN learning_levels l ON l.code = '3-5'
WHERE c.code = 'counting'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.question_text = 'How many fingers are on one hand?');

INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, '5', NULL, 1, 1 FROM questions q WHERE q.question_text = 'How many fingers are on one hand?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, '3', NULL, 0, 2 FROM questions q WHERE q.question_text = 'How many fingers are on one hand?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, '7', NULL, 0, 3 FROM questions q WHERE q.question_text = 'How many fingers are on one hand?' LIMIT 1;

INSERT INTO questions (category_id, level_id, question_text, question_image, question_audio, explanation, difficulty, language, is_active)
SELECT c.id, l.id, 'Which shape has three sides?', NULL, NULL, 'Shapes are part of early geometry learning.', 'easy', 'English', 1
FROM categories c JOIN learning_levels l ON l.code = '3-5'
WHERE c.code = 'shapes'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.question_text = 'Which shape has three sides?');

INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Triangle', NULL, 1, 1 FROM questions q WHERE q.question_text = 'Which shape has three sides?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Circle', NULL, 0, 2 FROM questions q WHERE q.question_text = 'Which shape has three sides?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Square', NULL, 0, 3 FROM questions q WHERE q.question_text = 'Which shape has three sides?' LIMIT 1;

INSERT INTO questions (category_id, level_id, question_text, question_image, question_audio, explanation, difficulty, language, is_active)
SELECT c.id, l.id, '5 + 3 = ?', NULL, NULL, 'Very simple addition for early mathematics.', 'easy', 'English', 1
FROM categories c JOIN learning_levels l ON l.code = '5-8'
WHERE c.code = 'addition'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.question_text = '5 + 3 = ?');

INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, '8', NULL, 1, 1 FROM questions q WHERE q.question_text = '5 + 3 = ?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, '7', NULL, 0, 2 FROM questions q WHERE q.question_text = '5 + 3 = ?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, '9', NULL, 0, 3 FROM questions q WHERE q.question_text = '5 + 3 = ?' LIMIT 1;

INSERT INTO questions (category_id, level_id, question_text, question_image, question_audio, explanation, difficulty, language, is_active)
SELECT c.id, l.id, '12 - 4 = ?', NULL, NULL, 'Beginner subtraction practice for older learners.', 'easy', 'English', 1
FROM categories c JOIN learning_levels l ON l.code = '5-8'
WHERE c.code = 'subtraction'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.question_text = '12 - 4 = ?');

INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, '8', NULL, 1, 1 FROM questions q WHERE q.question_text = '12 - 4 = ?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, '6', NULL, 0, 2 FROM questions q WHERE q.question_text = '12 - 4 = ?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, '9', NULL, 0, 3 FROM questions q WHERE q.question_text = '12 - 4 = ?' LIMIT 1;

INSERT INTO questions (category_id, level_id, question_text, question_image, question_audio, explanation, difficulty, language, is_active)
SELECT c.id, l.id, 'What is the name of our country?', NULL, NULL, 'A general knowledge question with local relevance.', 'easy', 'English', 1
FROM categories c JOIN learning_levels l ON l.code = '5-8'
WHERE c.code = 'gk-bd'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.question_text = 'What is the name of our country?');

INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Bangladesh', NULL, 1, 1 FROM questions q WHERE q.question_text = 'What is the name of our country?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'India', NULL, 0, 2 FROM questions q WHERE q.question_text = 'What is the name of our country?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Nepal', NULL, 0, 3 FROM questions q WHERE q.question_text = 'What is the name of our country?' LIMIT 1;

INSERT INTO questions (category_id, level_id, question_text, question_image, question_audio, explanation, difficulty, language, is_active)
SELECT c.id, l.id, 'What is the national fruit of Bangladesh?', NULL, NULL, 'Bangladeshi local knowledge for young learners.', 'easy', 'English', 1
FROM categories c JOIN learning_levels l ON l.code = '5-8'
WHERE c.code = 'gk-bd'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.question_text = 'What is the national fruit of Bangladesh?');

INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Jackfruit', NULL, 1, 1 FROM questions q WHERE q.question_text = 'What is the national fruit of Bangladesh?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Mango', NULL, 0, 2 FROM questions q WHERE q.question_text = 'What is the national fruit of Bangladesh?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Banana', NULL, 0, 3 FROM questions q WHERE q.question_text = 'What is the national fruit of Bangladesh?' LIMIT 1;

INSERT INTO questions (category_id, level_id, question_text, question_image, question_audio, explanation, difficulty, language, is_active)
SELECT c.id, l.id, 'What is the Bangla word for mother?', NULL, NULL, 'A simple Bangla vocabulary question.', 'easy', 'Bangla', 1
FROM categories c JOIN learning_levels l ON l.code = '5-8'
WHERE c.code = 'bangla-vocab'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.question_text = 'What is the Bangla word for mother?');

INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Ma', NULL, 1, 1 FROM questions q WHERE q.question_text = 'What is the Bangla word for mother?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Baba', NULL, 0, 2 FROM questions q WHERE q.question_text = 'What is the Bangla word for mother?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Vai', NULL, 0, 3 FROM questions q WHERE q.question_text = 'What is the Bangla word for mother?' LIMIT 1;

INSERT INTO questions (category_id, level_id, question_text, question_image, question_audio, explanation, difficulty, language, is_active)
SELECT c.id, l.id, 'Which planet do we live on?', NULL, NULL, 'A basic science question suitable for older children.', 'easy', 'English', 1
FROM categories c JOIN learning_levels l ON l.code = '5-8'
WHERE c.code = 'science-basic'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.question_text = 'Which planet do we live on?');

INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Earth', NULL, 1, 1 FROM questions q WHERE q.question_text = 'Which planet do we live on?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Moon', NULL, 0, 2 FROM questions q WHERE q.question_text = 'Which planet do we live on?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Sun', NULL, 0, 3 FROM questions q WHERE q.question_text = 'Which planet do we live on?' LIMIT 1;

INSERT INTO questions (category_id, level_id, question_text, question_image, question_audio, explanation, difficulty, language, is_active)
SELECT c.id, l.id, 'What is the opposite of hot?', NULL, NULL, 'English vocabulary can be used for very short comprehension tasks.', 'easy', 'English', 1
FROM categories c JOIN learning_levels l ON l.code = '5-8'
WHERE c.code = 'english-vocab'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.question_text = 'What is the opposite of hot?');

INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Cold', NULL, 1, 1 FROM questions q WHERE q.question_text = 'What is the opposite of hot?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Warm', NULL, 0, 2 FROM questions q WHERE q.question_text = 'What is the opposite of hot?' LIMIT 1;
INSERT IGNORE INTO question_options (question_id, option_text, option_image, is_correct, sort_order)
SELECT q.id, 'Soft', NULL, 0, 3 FROM questions q WHERE q.question_text = 'What is the opposite of hot?' LIMIT 1;

-- AI + gamification extension (safe to run after the original schema)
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

-- ============================================================================
-- EDUCATIONAL GAMES (ported from Phase 2 Games module): simple matching,
-- memory, sorting, counting, math, sequence and ordering games for children
-- 2-8. Games are deterministic and backend-validated (no AI scoring).
-- Each age level (2-3, 3-5, 5-8) has exactly 3 active games, each using a
-- different game mechanic. Games are completely separate from quiz points;
-- they have their own reward system (score out of 100, pass at 60).
-- ============================================================================
CREATE TABLE IF NOT EXISTS games (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(80) NOT NULL UNIQUE,
  title VARCHAR(150) NOT NULL,
  description TEXT,
  game_type VARCHAR(50) NOT NULL,
  category_id INT NULL,
  age_group_code VARCHAR(10),
  difficulty ENUM('easy', 'medium', 'hard') NOT NULL DEFAULT 'easy',
  instructions TEXT,
  game_config LONGTEXT,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_games_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS game_attempts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  child_id INT NOT NULL,
  game_id INT NOT NULL,
  score INT NOT NULL DEFAULT 0,
  max_score INT NOT NULL DEFAULT 100,
  result_status ENUM('pass', 'fail', 'incomplete') NOT NULL DEFAULT 'incomplete',
  completion_time_ms INT,
  is_correct TINYINT(1) NOT NULL DEFAULT 0,
  attempt_data LONGTEXT,
  started_at DATETIME NOT NULL,
  completed_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_game_attempts_child FOREIGN KEY (child_id) REFERENCES children(id) ON DELETE CASCADE,
  CONSTRAINT fk_game_attempts_game FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  INDEX idx_game_attempts_child (child_id),
  INDEX idx_game_attempts_game (game_id)
);

-- Level 2-3 games
INSERT INTO games (code, title, description, game_type, age_group_code, difficulty, instructions, is_active, sort_order)
SELECT 'fruit-matching', '🍎 Fruit Matching', 'Match identical fruits by selecting the correct pair.', 'matching', '2-3', 'easy', 'Look at the fruit shown. Find and tap the matching fruit from the choices.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM games WHERE code = 'fruit-matching');

INSERT INTO games (code, title, description, game_type, age_group_code, difficulty, instructions, is_active, sort_order)
SELECT 'memory-match', '🃏 Memory Match', 'Flip cards and find every matching pair.', 'memory', '2-3', 'easy', 'Tap two cards to flip them. If they match, they stay open. Find all the pairs!', 1, 2
WHERE NOT EXISTS (SELECT 1 FROM games WHERE code = 'memory-match');

INSERT INTO games (code, title, description, game_type, age_group_code, difficulty, instructions, is_active, sort_order)
SELECT 'shape-sorter', '🔷 Shape Sorter', 'Sort shapes into the correct group.', 'sort', '2-3', 'easy', 'Tap a shape, then tap the group it belongs in.', 1, 3
WHERE NOT EXISTS (SELECT 1 FROM games WHERE code = 'shape-sorter');

-- Level 3-5 games
INSERT INTO games (code, title, description, game_type, age_group_code, difficulty, instructions, is_active, sort_order)
SELECT 'color-matching', '🎨 Color Matching', 'Match target colors by selecting the right color box.', 'matching', '3-5', 'easy', 'Look at the target color. Tap the color box that matches it exactly.', 1, 4
WHERE NOT EXISTS (SELECT 1 FROM games WHERE code = 'color-matching');

INSERT INTO games (code, title, description, game_type, age_group_code, difficulty, instructions, is_active, sort_order)
SELECT 'counting-game', '🔢 Counting', 'Count objects and select the correct number.', 'counting', '3-5', 'easy', 'Count the objects shown. Tap the number that shows how many there are.', 1, 5
WHERE NOT EXISTS (SELECT 1 FROM games WHERE code = 'counting-game');

INSERT INTO games (code, title, description, game_type, age_group_code, difficulty, instructions, is_active, sort_order)
SELECT 'animal-matching', '🐶 Animal Game', 'Match animals by identifying and selecting the correct animal.', 'matching', '3-5', 'easy', 'Look at the animal shown. Tap the picture that shows the same animal.', 1, 6
WHERE NOT EXISTS (SELECT 1 FROM games WHERE code = 'animal-matching');

-- Deactivated on purpose: level 3-5 already has a tap-matching game
-- (color-matching). Animal Game used the identical mechanic, so it is
-- replaced by Pattern Repeat (a different kind of game) below. The row and
-- its history are kept, just hidden from children — nothing is deleted.
UPDATE games SET is_active = 0 WHERE code = 'animal-matching';

INSERT INTO games (code, title, description, game_type, age_group_code, difficulty, instructions, is_active, sort_order)
SELECT 'pattern-sequence', '🎵 Pattern Repeat', 'Watch the pattern and repeat it back.', 'sequence', '3-5', 'medium', 'Watch which buttons light up, then tap them back in the same order.', 1, 7
WHERE NOT EXISTS (SELECT 1 FROM games WHERE code = 'pattern-sequence');

-- Level 5-8 games
INSERT INTO games (code, title, description, game_type, age_group_code, difficulty, instructions, is_active, sort_order)
SELECT 'simple-math', '➕ Simple Math', 'Solve simple addition and subtraction problems.', 'math', '5-8', 'easy', 'Read the math problem. Tap the correct answer.', 1, 8
WHERE NOT EXISTS (SELECT 1 FROM games WHERE code = 'simple-math');

INSERT INTO games (code, title, description, game_type, age_group_code, difficulty, instructions, is_active, sort_order)
SELECT 'number-order', '🔢 Number Order', 'Arrange scrambled numbers from smallest to largest.', 'order', '5-8', 'medium', 'Tap the numbers in order, starting from the smallest.', 1, 9
WHERE NOT EXISTS (SELECT 1 FROM games WHERE code = 'number-order');

INSERT INTO games (code, title, description, game_type, age_group_code, difficulty, instructions, is_active, sort_order)
SELECT 'memory-master', '🧠 Memory Master', 'Match each number to its written word.', 'memory', '5-8', 'medium', 'Flip two cards at a time. Match a number card (like 3️⃣) to its word (like "Three").', 1, 10
WHERE NOT EXISTS (SELECT 1 FROM games WHERE code = 'memory-master');

-- ============================================================================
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
