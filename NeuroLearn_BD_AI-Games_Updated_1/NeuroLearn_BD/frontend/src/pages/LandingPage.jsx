import { Link } from 'react-router-dom';
import PageShell from '../components/PageShell';
import SectionTitle from '../components/SectionTitle';

const ageGroups = [
  {
    label: 'Age 2-3',
    title: 'Picture naming and simple sounds',
    body: 'Fruits, animals, body parts, simple matching, and guided visual recognition.'
  },
  {
    label: 'Age 3-5',
    title: 'Colors, shapes, and counting',
    body: 'Early learning with visual memory games, object recognition, and short practice rounds.'
  },
  {
    label: 'Age 5-8',
    title: 'Bangla, English, math, and knowledge',
    body: 'Addition, subtraction, national facts, vocabulary, and friendly academic practice.'
  }
];

export default function LandingPage() {
  return (
    <PageShell>
      <section className="hero-grid">
        <div className="surface surface-pad hero-panel animate-in">
          <span className="eyebrow">Rule-based adaptive learning</span>
          <h1 className="hero-title">Fun learning for children aged 2 to 8.</h1>
          <p className="hero-copy">
            NeuroLearn BD turns screen time into learning time with pictures, sounds, short games,
            encouragement, age-based practice, and a transparent IF-THEN adaptive system.
          </p>
          <div className="hero-actions">
            <Link to="/register" className="btn btn-primary">Start as Parent</Link>
            <Link to="/login" className="btn btn-secondary">Login</Link>
            <Link to="/learn" className="btn btn-neutral">See Learning Flow</Link>
          </div>

          <div className="mini-cards">
            <div className="mini-card">
              <span className="mini-label">Adaptive rule engine</span>
              <strong className="mini-number">IF score &gt;= 80%</strong>
              <span className="helper">Move gently to harder questions.</span>
            </div>
            <div className="mini-card">
              <span className="mini-label">Session length</span>
              <strong className="mini-number">5 questions</strong>
              <span className="helper">Short, repeatable, and easy to explain.</span>
            </div>
            <div className="mini-card">
              <span className="mini-label">Bangladesh focus</span>
              <strong className="mini-number">Bangla + English</strong>
              <span className="helper">Local content, familiar examples, and culture.</span>
            </div>
          </div>
        </div>

        <div className="surface surface-pad hero-panel animate-in">
          <SectionTitle
            eyebrow="Why it stands out"
            title="Academic, modern, and still manageable"
            description="The app is designed for a university Software Lab project: practical backend APIs, clean MySQL tables, and a polished child-friendly UI."
          />

          <div className="list-grid">
            <div className="content-card card-pad">
              <div className="label-row">
                <strong>Positive feedback</strong>
                <span className="pill">Always encouraging</span>
              </div>
              <p className="helper">Correct and incorrect answers both use gentle, motivating language.</p>
            </div>
            <div className="content-card card-pad">
              <div className="label-row">
                <strong>Rewards</strong>
                <span className="pill">Stars and coins</span>
              </div>
              <p className="helper">Children earn stars, coins, badges, and streak-based achievements.</p>
            </div>
            <div className="content-card card-pad">
              <div className="label-row">
                <strong>Early support warning</strong>
                <span className="pill">Not a diagnosis</span>
              </div>
              <p className="helper">If repeated difficulty appears, parents see a calm learning-support message only.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="surface surface-pad">
        <SectionTitle
          eyebrow="Age groups"
          title="Learning path by age"
          description="Each group uses a different mix of visual recognition, counting, vocabulary, and beginner academic content."
        />

        <div className="section-grid three">
          {ageGroups.map((group) => (
            <article key={group.label} className="category-card">
              <span className="tag">{group.label}</span>
              <h3>{group.title}</h3>
              <p className="helper">{group.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="surface surface-pad">
        <SectionTitle
          eyebrow="Bangladeshi context"
          title="Local educational content"
          description="The project includes Bangla and Bangladesh-related questions so it feels relevant in a local academic setting."
        />

        <div className="section-grid two">
          <div className="content-card card-pad">
            <h3>Examples for younger children</h3>
            <p className="helper">Apple, banana, cat, dog, birds, colors, shapes, and body parts with visual prompts.</p>
          </div>
          <div className="content-card card-pad">
            <h3>Examples for older children</h3>
            <p className="helper">Bangla alphabet, Bangla words, national flower, national fruit, national bird, and simple math.</p>
          </div>
        </div>
      </section>
    </PageShell>
  );
}