import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import SectionTitle from '../components/SectionTitle';
import ProgressBar from '../components/ProgressBar';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function PlayGamePage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [gameSession, setGameSession] = useState(null);
  const [currentRound, setCurrentRound] = useState(1);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [roundResult, setRoundResult] = useState(null);
  const [formNotice, setFormNotice] = useState('');
  const [busy, setBusy] = useState(false);

  // ---- Memory Match / Memory Master state ----
  const [flipped, setFlipped] = useState([]);
  const [matchedIds, setMatchedIds] = useState([]);
  const [moves, setMoves] = useState(0);
  const movesRef = useRef(0);

  // ---- Shape Sorter state ----
  const [placements, setPlacements] = useState({});
  const [selectedItem, setSelectedItem] = useState(null);

  // ---- Pattern Repeat (sequence) state ----
  const [playbackDone, setPlaybackDone] = useState(false);
  const [activePad, setActivePad] = useState(null);
  const [userSequence, setUserSequence] = useState([]);
  const timeoutsRef = useRef([]);

  // ---- Number Order state ----
  const [orderTaps, setOrderTaps] = useState([]);

  useEffect(() => {
    const stored = sessionStorage.getItem(`neurolearn-game-${attemptId}`);
    if (stored) {
      setGameSession(JSON.parse(stored));
    }
  }, [attemptId]);

  const roundContent = gameSession?.roundContent;

  // Reset all per-round interactive state whenever a new round arrives.
  useEffect(() => {
    setFlipped([]);
    setMatchedIds([]);
    setMoves(0);
    movesRef.current = 0;
    setPlacements({});
    setSelectedItem(null);
    setPlaybackDone(false);
    setActivePad(null);
    setUserSequence([]);
    setOrderTaps([]);
    setSelectedAnswer(null);

    timeoutsRef.current.forEach(clearTimeout);
    timeoutsRef.current = [];
  }, [roundContent]);

  // Auto-play the Pattern Repeat sequence, then let the child tap it back.
  useEffect(() => {
    if (!roundContent || roundContent.type !== 'sequence') return;

    const sequence = roundContent.sequence;
    let delay = 600;
    sequence.forEach((padId) => {
      const onId = setTimeout(() => setActivePad(padId), delay);
      const offId = setTimeout(() => setActivePad(null), delay + 500);
      timeoutsRef.current.push(onId, offId);
      delay += 750;
    });
    const doneId = setTimeout(() => setPlaybackDone(true), delay);
    timeoutsRef.current.push(doneId);

    return () => {
      timeoutsRef.current.forEach(clearTimeout);
      timeoutsRef.current = [];
    };
  }, [roundContent]);

  if (!gameSession) {
    return <div className="surface surface-pad">Loading game...</div>;
  }

  const { game, totalRounds } = gameSession;
  const rc = roundContent;
  const progress = ((currentRound - 1) / totalRounds) * 100;
  const isLastRound = currentRound >= totalRounds;

  const submitRoundAnswer = async () => {
    if (selectedAnswer === null || selectedAnswer === undefined) {
      setFormNotice('Please finish this round first.');
      return;
    }

    setFormNotice('');
    setBusy(true);
    try {
      const response = await api.submitGameAnswer(
        Number(attemptId),
        Number(localStorage.getItem('neurolearn_active_child_id')),
        game.id,
        currentRound,
        selectedAnswer,
        token
      );

      setRoundResult({
        correct: response.correct,
        feedback: response.feedback,
        correctAnswer: response.correctAnswer
      });

      setSelectedAnswer(null);

      if (isLastRound) {
        sessionStorage.setItem(`neurolearn-game-result-${attemptId}`, JSON.stringify(response));
        setTimeout(() => {
          navigate(`/game-result/${attemptId}`);
        }, 2000);
      } else {
        setTimeout(() => {
          setCurrentRound((c) => c + 1);
          setRoundResult(null);
          if (response.nextRound) {
            const newSession = { ...gameSession, roundContent: response.nextRound };
            sessionStorage.setItem(`neurolearn-game-${attemptId}`, JSON.stringify(newSession));
            setGameSession(newSession);
          }
        }, 1500);
      }
    } catch (error) {
      setFormNotice(error.message);
    } finally {
      setBusy(false);
    }
  };

  // ---- Memory Match / Memory Master ----
  const flipCard = (cardId) => {
    if (busy || flipped.length === 2) return;
    if (flipped.includes(cardId) || matchedIds.includes(cardId)) return;

    const newFlipped = [...flipped, cardId];
    setFlipped(newFlipped);

    if (newFlipped.length === 2) {
      movesRef.current += 1;
      setMoves(movesRef.current);

      const [id1, id2] = newFlipped;
      const card1 = rc.cards.find((c) => c.id === id1);
      const card2 = rc.cards.find((c) => c.id === id2);

      if (card1.matchId === card2.matchId) {
        const resolveId = setTimeout(() => {
          setMatchedIds((prev) => {
            const updated = [...prev, id1, id2];
            if (updated.length === rc.cards.length) {
              setSelectedAnswer({ moves: movesRef.current, matchedPairs: rc.pairsCount });
            }
            return updated;
          });
          setFlipped([]);
        }, 500);
        timeoutsRef.current.push(resolveId);
      } else {
        const resolveId = setTimeout(() => setFlipped([]), 900);
        timeoutsRef.current.push(resolveId);
      }
    }
  };

  // ---- Shape Sorter ----
  const placeItem = (binId) => {
    if (busy || !selectedItem) return;
    const nextPlacements = { ...placements, [selectedItem]: binId };
    setPlacements(nextPlacements);
    setSelectedItem(null);
    if (Object.keys(nextPlacements).length === rc.items.length) {
      setSelectedAnswer(nextPlacements);
    }
  };

  // ---- Pattern Repeat ----
  const tapPad = (padId) => {
    if (busy || !playbackDone || userSequence.length >= rc.length) return;
    const nextSeq = [...userSequence, padId];
    setUserSequence(nextSeq);
    if (nextSeq.length === rc.length) {
      setSelectedAnswer(nextSeq);
    }
  };

  // ---- Number Order ----
  const tapNumber = (numberEntry) => {
    if (busy || orderTaps.some((t) => t.id === numberEntry.id)) return;
    const nextTaps = [...orderTaps, numberEntry];
    setOrderTaps(nextTaps);
    if (nextTaps.length === rc.numbers.length) {
      setSelectedAnswer(nextTaps.map((t) => t.value));
    }
  };

  const renderRoundContent = () => {
    switch (rc.type) {
      case 'matching':
        return (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <div style={{ fontSize: '4rem' }}>{rc.target.emoji}</div>
              <p style={{ fontSize: '1.1rem', fontWeight: 600, marginTop: '1rem' }}>{rc.instruction}</p>
            </div>

            <div className="section-grid two">
              {rc.choices.map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  className={`option-card ${selectedAnswer === choice.id ? 'selected' : ''}`}
                  onClick={() => setSelectedAnswer(choice.id)}
                  disabled={busy}
                >
                  <div style={{ fontSize: '3rem' }}>{choice.emoji}</div>
                  <strong>{choice.name}</strong>
                </button>
              ))}
            </div>
          </div>
        );

      case 'counting':
        return (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <div style={{ fontSize: '2.5rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.5rem' }}>
                {rc.objects.map((obj, idx) => (
                  <span key={idx}>{obj}</span>
                ))}
              </div>
              <p style={{ fontSize: '1.1rem', fontWeight: 600, marginTop: '1rem' }}>{rc.instruction}</p>
            </div>

            <div className="section-grid two">
              {rc.choices.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  className={`option-card ${selectedAnswer === choice ? 'selected' : ''}`}
                  onClick={() => setSelectedAnswer(choice)}
                  disabled={busy}
                >
                  <strong style={{ fontSize: '2rem' }}>{choice}</strong>
                </button>
              ))}
            </div>
          </div>
        );

      case 'math':
        return (
          <div>
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <div style={{ fontSize: '2.5rem', fontWeight: 700 }}>{rc.operation}</div>
              <p style={{ fontSize: '1.1rem', fontWeight: 600, marginTop: '1rem' }}>{rc.instruction}</p>
            </div>

            <div className="section-grid two">
              {rc.choices.map((choice) => (
                <button
                  key={choice}
                  type="button"
                  className={`option-card ${selectedAnswer === choice ? 'selected' : ''}`}
                  onClick={() => setSelectedAnswer(choice)}
                  disabled={busy}
                >
                  <strong style={{ fontSize: '2rem' }}>{choice}</strong>
                </button>
              ))}
            </div>
          </div>
        );

      case 'memory':
        return (
          <div>
            <p style={{ fontSize: '1.1rem', fontWeight: 600, textAlign: 'center', marginBottom: '1rem' }}>{rc.instruction}</p>
            <p className="helper" style={{ textAlign: 'center', marginBottom: '1rem' }}>
              Moves: {moves} &middot; Pairs found: {matchedIds.length / 2} / {rc.pairsCount}
            </p>
            <div className="memory-grid">
              {rc.cards.map((card) => {
                const isFaceUp = flipped.includes(card.id) || matchedIds.includes(card.id);
                const isMatched = matchedIds.includes(card.id);
                return (
                  <button
                    key={card.id}
                    type="button"
                    className={`memory-card ${isFaceUp ? 'flipped' : ''} ${isMatched ? 'matched' : ''} ${card.kind === 'word' ? 'word' : ''}`}
                    onClick={() => flipCard(card.id)}
                    disabled={busy || isFaceUp}
                  >
                    {isFaceUp ? card.display : '❓'}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 'sort':
        return (
          <div>
            <p style={{ fontSize: '1.1rem', fontWeight: 600, textAlign: 'center', marginBottom: '1rem' }}>{rc.instruction}</p>

            <div className="sort-items-row">
              {rc.items.map((item) => {
                const isPlaced = Boolean(placements[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`sort-item ${selectedItem === item.id ? 'selected' : ''} ${isPlaced ? 'placed' : ''}`}
                    onClick={() => !isPlaced && setSelectedItem(item.id)}
                    disabled={busy || isPlaced}
                  >
                    <span style={{ fontSize: '2rem' }}>{item.emoji}</span>
                  </button>
                );
              })}
            </div>

            <div className="section-grid two" style={{ marginTop: '1.5rem' }}>
              {rc.bins.map((bin) => {
                const filledItem = rc.items.find((item) => placements[item.id] === bin.id);
                return (
                  <button
                    key={bin.id}
                    type="button"
                    className={`sort-bin ${filledItem ? 'filled' : ''}`}
                    onClick={() => placeItem(bin.id)}
                    disabled={busy || !selectedItem}
                  >
                    <div style={{ fontSize: '1.6rem' }}>{bin.emoji}</div>
                    <strong>{bin.label}</strong>
                    {filledItem && <div style={{ fontSize: '1.5rem', marginTop: '0.35rem' }}>{filledItem.emoji}</div>}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 'sequence':
        return (
          <div>
            <p style={{ fontSize: '1.1rem', fontWeight: 600, textAlign: 'center', marginBottom: '0.5rem' }}>{rc.instruction}</p>
            <p className="helper" style={{ textAlign: 'center', marginBottom: '1rem' }}>
              {playbackDone ? `Your turn — tapped ${userSequence.length} of ${rc.length}` : 'Watch carefully...'}
            </p>
            <div className="sequence-grid">
              {rc.buttons.map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  className={`sequence-pad ${activePad === btn.id ? 'active' : ''}`}
                  style={{ background: btn.color }}
                  onClick={() => tapPad(btn.id)}
                  disabled={busy || !playbackDone || userSequence.length >= rc.length}
                >
                  {btn.emoji}
                </button>
              ))}
            </div>
          </div>
        );

      case 'order':
        return (
          <div>
            <p style={{ fontSize: '1.1rem', fontWeight: 600, textAlign: 'center', marginBottom: '0.5rem' }}>{rc.instruction}</p>
            <p className="helper" style={{ textAlign: 'center', marginBottom: '1rem' }}>
              Your order: {orderTaps.map((t) => t.value).join(' → ') || '(tap numbers below)'}
            </p>
            <div className="section-grid two">
              {rc.numbers.map((entry) => {
                const isTapped = orderTaps.some((t) => t.id === entry.id);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    className={`option-card ${isTapped ? 'selected' : ''}`}
                    onClick={() => tapNumber(entry)}
                    disabled={busy || isTapped}
                  >
                    <strong style={{ fontSize: '2rem' }}>{entry.value}</strong>
                  </button>
                );
              })}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="quiz-wrap">
      <section className="surface surface-pad animate-in">
        <div className="quiz-topline">
          <SectionTitle
            eyebrow="Playing game"
            title={game.title}
            description={totalRounds > 1 ? `Round ${currentRound} of ${totalRounds}` : 'One round — give it your best!'}
          />
        </div>
        <ProgressBar value={progress} />
      </section>

      <section className="surface surface-pad animate-in">
        {renderRoundContent()}

        {formNotice && <div className="quiz-feedback" style={{ marginTop: '1rem' }}>{formNotice}</div>}

        {roundResult && (
          <div className={`quiz-feedback ${roundResult.correct ? 'correct' : 'wrong'}`} style={{ marginTop: '1rem' }}>
            <div>{roundResult.feedback}</div>
          </div>
        )}

        <div className="hero-actions" style={{ marginTop: '1rem' }}>
          <button className="btn btn-primary" type="button" onClick={submitRoundAnswer} disabled={busy || selectedAnswer === null}>
            {isLastRound ? 'Finish Game' : 'Next Round'}
          </button>
          <button className="btn btn-neutral" type="button" onClick={() => navigate('/games')}>
            Exit Game
          </button>
        </div>
      </section>
    </div>
  );
}
