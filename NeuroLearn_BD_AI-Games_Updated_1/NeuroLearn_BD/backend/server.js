import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import authRoutes from './routes/authApiRoutes.js';
import childRoutes from './routes/childApiRoutes.js';
import learningRoutes from './routes/learningApiRoutes.js';
import dashboardRoutes from './routes/dashboardApiRoutes.js';
import adminRoutes from './routes/adminApiRoutes.js';
import aiFeatureRoutes from './routes/aiFeatureRoutes.js';
import gamesRoutes from './routes/gamesApiRoutes.js';
import aiVideoLearningRoutes from './routes/aiVideoLearningRoutes.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());


app.use('/ai-images', express.static(path.join(__dirname, 'public', 'ai-images')));
app.use('/ai-videos', express.static(path.join(__dirname, 'public', 'ai-videos')));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'NeuroLearn BD API is running',
    mode: 'AI-first-local-Ollama-plus-rule-based-core'
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/children', childRoutes);
app.use('/api/learning', learningRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ai', aiFeatureRoutes);
app.use('/api/games', gamesRoutes);
app.use('/api/ai-video-learning', aiVideoLearningRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(error.status || 500).json({
    message: error.message || 'Internal server error'
  });
});

app.listen(PORT, () => {
  console.log(`NeuroLearn BD API running on port ${PORT}`);
});