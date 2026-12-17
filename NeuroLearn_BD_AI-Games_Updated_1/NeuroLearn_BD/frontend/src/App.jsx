import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import PageShell from './components/PageShell';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ParentDashboardPage from './pages/ParentDashboardPage';
import ChildDashboardPage from './pages/ChildDashboardPage';
import LearningPage from './pages/LearningPage';
import QuizPage from './pages/QuizPage';
import ResultPage from './pages/ResultPage';
import CelebrationPage from './pages/CelebrationPage';
import StickerRevealPage from './pages/StickerRevealPage';
import StickerAlbumPage from './pages/StickerAlbumPage';
import StickerShopPage from './pages/StickerShopPage';
import ProgressPage from './pages/ProgressPage';
import TeacherDashboardPage from './pages/TeacherDashboardPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AIHubPage from './pages/AIHubPage';
import FriendsQuizPage from './pages/FriendsQuizPage';
import FriendsQuizPlayPage from './pages/FriendsQuizPlayPage';
import GamesPage from './pages/GamesPage';
import PlayGamePage from './pages/PlayGamePage';
import GameResultPage from './pages/GameResultPage';
import AIVideoLearningPage from './pages/AIVideoLearningPage';

function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute allowedRoles={["Parent", "Admin"]} />}>
        <Route path="/parent" element={<PageShell><ParentDashboardPage /></PageShell>} />
        <Route path="/child/:id" element={<PageShell><ChildDashboardPage /></PageShell>} />
        <Route path="/learn" element={<PageShell><LearningPage /></PageShell>} />
        <Route path="/quiz/:sessionId" element={<PageShell><QuizPage /></PageShell>} />
        <Route path="/celebrate/:sessionId" element={<PageShell><CelebrationPage /></PageShell>} />
        <Route path="/result/:sessionId" element={<PageShell><ResultPage /></PageShell>} />
        <Route path="/sticker-reveal/:sessionId" element={<PageShell><StickerRevealPage /></PageShell>} />
        <Route path="/child/:id/stickers" element={<PageShell><StickerAlbumPage /></PageShell>} />
        <Route path="/child/:id/stickers/shop" element={<PageShell><StickerShopPage /></PageShell>} />
        <Route path="/progress" element={<PageShell><ProgressPage /></PageShell>} />
        <Route path="/ai-hub" element={<PageShell><AIHubPage /></PageShell>} />
        <Route path="/friends-quiz" element={<PageShell><FriendsQuizPage /></PageShell>} />
        <Route path="/friends-quiz/:id" element={<PageShell><FriendsQuizPlayPage /></PageShell>} />
        <Route path="/games" element={<PageShell><GamesPage /></PageShell>} />
        <Route path="/play-game/:attemptId" element={<PageShell><PlayGamePage /></PageShell>} />
        <Route path="/game-result/:attemptId" element={<PageShell><GameResultPage /></PageShell>} />
        <Route path="/child/:id/ai-video" element={<PageShell><AIVideoLearningPage /></PageShell>} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["Teacher", "Admin"]} />}>
        <Route path="/teacher" element={<PageShell><TeacherDashboardPage /></PageShell>} />
      </Route>

      <Route element={<ProtectedRoute allowedRoles={["Admin"]} />}>
        <Route path="/admin" element={<PageShell><AdminDashboardPage /></PageShell>} />
      </Route>

      <Route path="*" element={<Navigate to={user ? '/parent' : '/'} replace />} />
    </Routes>
  );
}

export default App;
