

const GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

function buildPrompt({ categoryName, ageGroup, count }) {
  return `You are writing a multiple-choice quiz for a children's learning app.

Category: "${categoryName}"
Target age group: ${ageGroup} years old
Number of questions to write: ${count}

Rules:
- Each question must have exactly 4 answer options, with exactly ONE correct answer.
- Keep language simple and age-appropriate for a ${ageGroup} year old child.
- Every question must be clearly about the "${categoryName}" topic — do not mix in unrelated topics.
- Do NOT repeat the same question twice.
- Respond with ONLY valid JSON, no other text, no markdown code fences, in exactly this shape:

[
  {
    "prompt": "question text here",
    "options": ["optionA", "optionB", "optionC", "optionD"],
    "correctAnswer": "optionA"
  }
]`;
}

export async function generateQuestionsWithAI({ categoryName, ageGroup, count = 15 }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const error = new Error('GEMINI_API_KEY is not set in .env — AI question generation is unavailable.');
    error.status = 500;
    throw error;
  }

  const response = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: buildPrompt({ categoryName, ageGroup, count }) }] }]
    })
  });

  if (!response.ok) {
    const text = await response.text();
    const error = new Error(`AI question generation failed: ${response.status} ${text}`);
    error.status = 502;
    throw error;
  }

  const data = await response.json();
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';

  let parsed;
  try {

    const cleaned = rawText.replace(/```json|```/g, '').trim();
    parsed = JSON.parse(cleaned);
  } catch (e) {
    const error = new Error('AI response was not valid JSON. Try again.');
    error.status = 502;
    throw error;
  }

  if (!Array.isArray(parsed)) {
    const error = new Error('AI response was not a JSON array of questions.');
    error.status = 502;
    throw error;
  }


  return parsed.filter(
    (q) =>
      q &&
      typeof q.prompt === 'string' &&
      Array.isArray(q.options) &&
      q.options.length === 4 &&
      q.options.includes(q.correctAnswer)
  );
}