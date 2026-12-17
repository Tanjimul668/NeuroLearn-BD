import { query } from '../config/db.js';
import { generateFunFact, generateStory } from './aiFeatureService.js';

export const RANKS = [
  { position: 1, name: 'Beginner', min: 0 },
  { position: 2, name: 'Learner', min: 100 },
  { position: 3, name: 'Explorer', min: 300 },
  { position: 4, name: 'Achiever', min: 600 },
  { position: 5, name: 'Master', min: 1000 }
];

export function getRank(points) {
  let rank = RANKS[0];
  for (const item of RANKS) if (points >= item.min) rank = item;
  return rank;
}

export async function updateChildPoints(childId, correctAnswers, wrongAnswers) {
  const delta = (Number(correctAnswers) * 10) - (Number(wrongAnswers) * 5);
  await query('UPDATE children SET points = GREATEST(0, points + ?), rank_position = 1 WHERE id = ?', [delta, Number(childId)]);
  const rows = await query('SELECT points FROM children WHERE id = ?', [Number(childId)]);
  const points = Number(rows[0]?.points || 0);
  const rank = getRank(points);
  await query('UPDATE children SET rank_position = ? WHERE id = ?', [rank.position, Number(childId)]);
  return { points, rank };
}

export async function getGamificationSummary(childId) {
  const rows = await query('SELECT points, rank_position FROM children WHERE id = ?', [Number(childId)]);
  const points = Number(rows[0]?.points || 0);
  const rank = getRank(points);
  const next = RANKS.find(r => r.min > points) || null;
  return { points, rank, nextRank: next, pointsToNext: next ? next.min - points : 0 };
}

export async function getOrCreateDailyFact(childId) {
  const today = new Date().toISOString().slice(0, 10);
  const existing = await query('SELECT id, character_name, fact, topic, question, fact_date FROM ai_character_facts WHERE child_id = ? AND fact_date = ?', [Number(childId), today]);
  if (existing[0]) return existing[0];
  const child = await query('SELECT name, age FROM children WHERE id = ?', [Number(childId)]);
  if (!child[0]) throw Object.assign(new Error('Child not found.'), { status: 404 });
  const generated = await generateFunFact({ childName: child[0].name, age: child[0].age });
  await query('INSERT INTO ai_character_facts (child_id, character_name, fact, topic, question, fact_date) VALUES (?, ?, ?, ?, ?, ?)', [childId, 'Mimi', generated.fact, generated.topic || 'General Knowledge', generated.question || null, today]);
  return { character_name: 'Mimi', fact: generated.fact, topic: generated.topic || 'General Knowledge', question: generated.question || null, fact_date: today };
}

export async function getStoryStatus(childId) {
  const childRows = await query('SELECT name, age FROM children WHERE id = ?', [Number(childId)]);
  if (!childRows[0]) throw Object.assign(new Error('Child not found.'), { status: 404 });
  const countRows = await query("SELECT COUNT(*) AS total FROM learning_sessions WHERE child_id = ? AND status = 'Completed'", [Number(childId)]);
  const completed = Number(countRows[0]?.total || 0);
  const milestone = Math.floor(completed / 30) * 30;
  if (milestone < 30) return { unlocked: false, completedQuizzes: completed, nextUnlock: 30, story: null };
  const existing = await query('SELECT * FROM ai_stories WHERE child_id = ? AND unlock_milestone = ? LIMIT 1', [Number(childId), milestone]);
  if (existing[0]) return { unlocked: true, completedQuizzes: completed, nextUnlock: milestone + 30, story: existing[0] };
  const generated = await generateStory({ childName: childRows[0].name, age: childRows[0].age, milestone });
  const insert = await query('INSERT INTO ai_stories (child_id, unlock_milestone, title, story_content, lesson) VALUES (?, ?, ?, ?, ?)', [childId, milestone, generated.title, generated.story, generated.lesson || null]);
  const story = (await query('SELECT * FROM ai_stories WHERE id = ?', [insert.insertId]))[0];
  return { unlocked: true, completedQuizzes: completed, nextUnlock: milestone + 30, story };
}

function roomCode() { return Math.random().toString(36).slice(2, 8).toUpperCase(); }
const roomCache = new Map();
const startingRooms = new Set();

async function attachNames(room) {
  const missing = Array.from(room.players.values()).filter(p => !p.name).map(p => p.child_id);
  if (!missing.length) return;
  const placeholders = missing.map(() => '?').join(',');
  const rows = await query(`SELECT id, name FROM children WHERE id IN (${placeholders})`, missing);
  rows.forEach(r => { const p = room.players.get(Number(r.id)); if (p) p.name = r.name; });
}

export async function createRoom(childId, categoryId) {
  let code = roomCode();
  for (let i = 0; i < 5; i++) {
    const exists = await query('SELECT id FROM multiplayer_rooms WHERE room_code = ?', [code]);
    if (!exists.length) break; code = roomCode();
  }
  const result = await query('INSERT INTO multiplayer_rooms (room_code, host_child_id, category_id) VALUES (?, ?, ?)', [code, childId, categoryId || null]);
  const room = { id: result.insertId, code, hostChildId: Number(childId), categoryId: categoryId || null, players: new Map(), status: 'waiting', questions: null };
  roomCache.set(room.id, room);
  await joinRoomInternal(room, childId);
  await attachNames(room);
  return roomView(room);
}

async function loadRoom(id) {
  if (roomCache.has(Number(id))) return roomCache.get(Number(id));
  const rows = await query('SELECT * FROM multiplayer_rooms WHERE id = ?', [Number(id)]);
  if (!rows[0]) return null;
  const room = { id: rows[0].id, code: rows[0].room_code, hostChildId: rows[0].host_child_id, categoryId: rows[0].category_id, status: rows[0].status, questions: null, players: new Map() };
  const players = await query('SELECT * FROM multiplayer_players WHERE room_id = ?', [room.id]);
  players.forEach(p => room.players.set(p.child_id, { ...p }));
  roomCache.set(room.id, room); return room;
}

async function joinRoomInternal(room, childId) {
  if (room.players.size >= 6 && !room.players.has(Number(childId))) throw Object.assign(new Error('Room is full (maximum 6 players).'), { status: 400 });
  if (!room.players.has(Number(childId))) {
    await query('INSERT INTO multiplayer_players (room_id, child_id) VALUES (?, ?)', [room.id, childId]);
    room.players.set(Number(childId), { child_id: Number(childId), status: 'joined' });
  }
}

export async function joinRoom(roomCodeValue, childId) {
  const rows = await query('SELECT id FROM multiplayer_rooms WHERE room_code = ? AND status <> \'completed\'', [String(roomCodeValue).toUpperCase()]);
  if (!rows[0]) throw Object.assign(new Error('Room not found.'), { status: 404 });
  const room = await loadRoom(rows[0].id); await joinRoomInternal(room, childId); await attachNames(room); return roomView(room);
}

export async function getRoom(roomId) { const room = await loadRoom(roomId); if (!room) throw Object.assign(new Error('Room not found.'), { status: 404 }); await attachNames(room); return roomView(room); }

function roomView(room) {
  return {
    id: room.id, roomCode: room.code, status: room.status, categoryId: room.categoryId, hostChildId: room.hostChildId,
    players: Array.from(room.players.values()).map(p => ({ childId: p.child_id, name: p.name || `Player ${p.child_id}`, status: p.status, elapsedMs: p.elapsed_ms, correctAnswers: p.correct_answers, bonusPoints: p.bonus_points })),
    questions: room.questions ? room.questions.map(q => ({ prompt: q.prompt, options: q.options, explanation: q.explanation, correctAnswer: q.correctAnswer })) : undefined
  };
}

export async function startRoom(roomId) {
  if (startingRooms.has(Number(roomId))) {
    const existingRoom = await loadRoom(roomId);
    await attachNames(existingRoom);
    return roomView(existingRoom);
  }
  startingRooms.add(Number(roomId));
  try {
    const room = await loadRoom(roomId);
    if (!room) throw Object.assign(new Error('Room not found.'), { status: 404 });
    if (room.players.size < 2) throw Object.assign(new Error('At least 2 players are needed.'), { status: 400 });
    if (!room.questions) {
      const existingQs = await query('SELECT question_order, prompt, options_json, correct_answer FROM multiplayer_questions WHERE room_id = ? ORDER BY question_order', [room.id]);
      if (existingQs.length) {
        room.questions = existingQs.map(q => ({ prompt: q.prompt, options: JSON.parse(q.options_json), correctAnswer: q.correct_answer }));
      } else {
        const cats = await query('SELECT name, age_group_code FROM categories WHERE id = ?', [room.categoryId]);
        const categoryName = cats[0]?.name || 'General Knowledge';
        const ageGroup = cats[0]?.age_group_code || '5-8';
        const { generateQuiz } = await import('./aiFeatureService.js');
        room.questions = await generateQuiz({ categoryName, ageGroup, count: 5 });
        for (let i = 0; i < room.questions.length; i++) {
          await query('INSERT INTO multiplayer_questions (room_id, question_order, prompt, options_json, correct_answer) VALUES (?, ?, ?, ?, ?)', [room.id, i + 1, room.questions[i].prompt, JSON.stringify(room.questions[i].options), room.questions[i].correctAnswer]);
        }
      }
    }
    room.status = 'active';
    await query("UPDATE multiplayer_rooms SET status='active', started_at=NOW() WHERE id=?", [room.id]);
    const now = new Date().toISOString().slice(0,19).replace('T',' ');
    await query("UPDATE multiplayer_players SET status='joined', started_at=? WHERE room_id=?", [now, room.id]);
    await attachNames(room);
    return roomView(room);
  } finally {
    startingRooms.delete(Number(roomId));
  }
}

export async function submitRoom(roomId, childId, correctAnswers, elapsedMs) {
  const room = await loadRoom(roomId); if (!room) throw Object.assign(new Error('Room not found.'), { status: 404 });
  const p = room.players.get(Number(childId)); if (!p) throw Object.assign(new Error('Player is not in this room.'), { status: 400 });
  const now = new Date().toISOString().slice(0,19).replace('T',' ');
  p.status = 'submitted'; p.completed_at = now; p.elapsed_ms = Number(elapsedMs); p.correct_answers = Number(correctAnswers);
  await query('UPDATE multiplayer_players SET status=\'submitted\', completed_at=?, elapsed_ms=?, correct_answers=? WHERE room_id=? AND child_id=?', [now, p.elapsed_ms, p.correct_answers, room.id, childId]);
  const all = Array.from(room.players.values()).filter(x => x.status === 'submitted' || x.status === 'winner');
  if (all.length === room.players.size) await finalizeRoom(room);
  await attachNames(room);
  return roomView(room);
}

async function finalizeRoom(room) {
  const submitted = Array.from(room.players.values()).filter(p => p.status === 'submitted');
  submitted.sort((a,b) => (b.correct_answers - a.correct_answers) || (a.elapsed_ms - b.elapsed_ms));
  if (submitted[0]) {
    submitted[0].status = 'winner'; submitted[0].bonus_points = 10;
    await query('UPDATE multiplayer_players SET status=\'winner\', bonus_points=10 WHERE room_id=? AND child_id=?', [room.id, submitted[0].child_id]);
    await query('UPDATE children SET points = points + 10 WHERE id=?', [submitted[0].child_id]);
    const rank = getRank(Number((await query('SELECT points FROM children WHERE id=?',[submitted[0].child_id]))[0]?.points || 0));
    await query('UPDATE children SET rank_position=? WHERE id=?', [rank.position, submitted[0].child_id]);
  }
  room.status = 'completed'; await query("UPDATE multiplayer_rooms SET status='completed', finished_at=NOW() WHERE id=?", [room.id]);
}