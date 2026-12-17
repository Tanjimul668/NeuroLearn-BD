import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SectionTitle from '../components/SectionTitle';
import ProgressBar from '../components/ProgressBar';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function GamesPage() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [children, setChildren] = useState([]);
  const [games, setGames] = useState([]);
  const [levelProgress, setLevelProgress] = useState(null);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Load the parent's children once.
  useEffect(() => {
    api
      .getChildren(token)
      .then((childrenResponse) => {
        setChildren(childrenResponse.children || []);
        if (childrenResponse.children?.[0]) setSelectedChildId(String(childrenResponse.children[0].id));
      })
      .catch((error) => setMessage(error.message));
  }, [token]);

  // Every time the selected child changes, reload their games (locked to
  // their own age level by the backend) and their level progress.
  useEffect(() => {
    if (!selectedChildId) {
      setGames([]);
      setLevelProgress(null);
      return;
    }

    localStorage.setItem('neurolearn_active_child_id', String(selectedChildId));

    Promise.all([api.getGames(selectedChildId, token), api.getLevelProgress(selectedChildId, token)])
      .then(([gamesResponse, progressResponse]) => {
        setGames(gamesResponse.games || []);
        setLevelProgress(progressResponse.progress || null);
      })
      .catch((error) => setMessage(error.message));
  }, [selectedChildId, token]);

  const playGame = async (gameId) => {
    if (!selectedChildId) {
      setMessage('Please select a child first.');
      return;
    }

    setLoading(true);
    setMessage('');
    try {
      const response = await api.startGame(Number(selectedChildId), gameId, token);
      // Store game session in sessionStorage
      sessionStorage.setItem(`neurolearn-game-${response.attemptId}`, JSON.stringify(response));
      navigate(`/play-game/${response.attemptId}`);
    } catch (error) {
      setMessage(error.message);
      setLoading(false);
    }
  };

  const selectedChild = children.find((c) => String(c.id) === String(selectedChildId));

  return (
    <div className="page-stack">
      <section className="surface surface-pad animate-in">
        <SectionTitle
          eyebrow="Educational Games"
          title="Pick a game and play!"
          description="Every game is unlocked based on this child's age level. Finish games to level up!"
        />

        <div className="form-grid two">
          <div className="field">
            <label>Child profile</label>
            <select value={selectedChildId} onChange={(event) => setSelectedChildId(event.target.value)}>
              {children.map((child) => (
                <option key={child.id} value={child.id}>
                  {child.name} - Age {child.age}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Games unlocked for this level</label>
            <input type="text" value={`${games.length} games available`} disabled />
          </div>
        </div>

        {message && <div className="quiz-feedback" style={{ marginTop: '1rem' }}>{message}</div>}
      </section>

      {levelProgress && levelProgress.totalGames > 0 && (
        <section className="surface surface-pad animate-in">
          <SectionTitle
            eyebrow={`Level ${levelProgress.ageGroup}`}
            title={
              levelProgress.levelComplete
                ? `🎉 ${selectedChild ? selectedChild.name : 'Your child'} has passed every game in this level!`
                : `${levelProgress.gamesPassed} of ${levelProgress.totalGames} games passed in this level`
            }
            description={
              levelProgress.levelComplete
                ? 'Ask a teacher/parent to move this child up to the next level when ready.'
                : 'Pass every game below to complete this level.'
            }
          />
          <ProgressBar value={levelProgress.percentComplete} />
        </section>
      )}

      <section className="surface surface-pad">
        <SectionTitle
          eyebrow="Available Games"
          title="Choose a game"
          description="These games are locked to this child's own age level — a different level's games won't appear here."
        />

        <div className="section-grid three">
          {games.map((game) => {
            const gameProgress = levelProgress?.games?.find((g) => g.gameId === game.id);
            return (
              <article key={game.id} className="category-card">
                <div className="label-row">
                  <h3 style={{ margin: 0 }}>{game.title}</h3>
                  {gameProgress?.passed && <span className="tag" style={{ background: 'var(--success)' }}>✓ Passed</span>}
                </div>
                <p className="helper" style={{ marginTop: '0.5rem' }}>
                  {game.description}
                </p>
                <div className="pill-row" style={{ marginTop: '0.5rem' }}>
                  <span className="pill">Age {game.ageGroup}</span>
                  <span className="tag">{game.difficulty}</span>
                  {gameProgress && gameProgress.bestScore > 0 && <span className="tag">Best: {gameProgress.bestScore}/100</span>}
                </div>
                <div className="hero-actions" style={{ marginTop: '1rem' }}>
                  <button
                    className="btn btn-primary"
                    type="button"
                    onClick={() => playGame(game.id)}
                    disabled={loading || !selectedChildId}
                  >
                    {gameProgress?.passed ? 'Play Again' : 'Play'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {!games.length && (
          <div className="empty-state">
            {selectedChildId ? 'No games are unlocked for this level yet. Check back soon!' : 'Select a child to see their games.'}
          </div>
        )}
      </section>
    </div>
  );
}
