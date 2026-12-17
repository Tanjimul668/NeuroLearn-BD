// Manually curated, ORIGINAL, self-hosted educational videos — one per
// NeuroLearn category. These replaced the YouTube-embed step (which sent the
// child to an outside platform — clicking the video title, channel name, the
// "Watch on YouTube" button, or an end-screen suggestion would all navigate
// away from NeuroLearn) with short, simple, hand-drawn flashcard-style
// animations rendered directly for this project (plain shapes/text — no
// stock footage, no third-party clips), so nothing about them is copyrighted
// and nothing ever sends the child to another site. They are served straight
// from OUR OWN backend at /ai-videos/<fileName> (see server.js's
// `app.use('/ai-videos', express.static(...))`) and played with a normal
// HTML <video> tag on the frontend, not an <iframe>.
//
// This is intentionally separate from Gemini/Veo: Gemini is still used (see
// aiVideoPlanService.js) to generate Nero's dynamic, age/level-appropriate
// welcome message, interactive questions, and fun fact around each video —
// only the VIDEO CLIP itself is a fixed, pre-rendered local file.
//
// To swap any of these for a nicer/longer video later, just drop a new file
// into backend/public/ai-videos/ and update `fileName` (and `durationSeconds`
// — used for progress tracking — to match the new file's real length).
export const CURATED_VIDEOS = {
  fruits: {
    fileName: 'fruits.mp4',
    title: 'Fruits for Kids',
    durationSeconds: 19
  },
  animals: {
    fileName: 'animals.mp4',
    title: 'Wild Animals for Kids',
    durationSeconds: 19
  },
  'body-parts': {
    fileName: 'body-parts.mp4',
    title: 'Head, Shoulders, Knees & Toes',
    durationSeconds: 15
  },
  colors: {
    fileName: 'colors.mp4',
    title: 'Colors for Kids',
    durationSeconds: 18
  },
  shapes: {
    fileName: 'shapes.mp4',
    title: 'Shapes for Kids',
    durationSeconds: 16
  },
  counting: {
    fileName: 'counting.mp4',
    title: 'Learn to Count 1 to 10',
    durationSeconds: 24
  },
  addition: {
    fileName: 'addition.mp4',
    title: "Let's Add!",
    durationSeconds: 14
  },
  subtraction: {
    fileName: 'subtraction.mp4',
    title: "Let's Subtract!",
    durationSeconds: 15
  },
  'bangla-vocab': {
    fileName: 'bangla-vocab.mp4',
    title: 'অ আ ক খ শেখা (Learn Bengali Letters)',
    durationSeconds: 20
  },
  'gk-bd': {
    fileName: 'gk-bd.mp4',
    title: 'Bangladesh: National Symbols',
    durationSeconds: 18
  },
  'science-basic': {
    fileName: 'science-basic.mp4',
    title: 'Easy Science for Kids',
    durationSeconds: 18
  },
  'english-vocab': {
    fileName: 'english-vocab.mp4',
    title: 'Opposite Words for Kids',
    durationSeconds: 18
  }
};

export function getCuratedVideoForCategory(categoryCode) {
  return CURATED_VIDEOS[categoryCode] || null;
}
