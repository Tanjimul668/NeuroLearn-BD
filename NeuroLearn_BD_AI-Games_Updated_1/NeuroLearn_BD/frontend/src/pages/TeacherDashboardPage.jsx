import { useEffect, useState } from 'react';
import SectionTitle from '../components/SectionTitle';
import ProgressBar from '../components/ProgressBar';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function TeacherDashboardPage() {
  const { token } = useAuth();
  const [students, setStudents] = useState([]);

  useEffect(() => {
    api.getTeacherDashboard(token).then((response) => setStudents(response.students || [])).catch(() => setStudents([]));
  }, [token]);

  return (
    <div className="page-stack animate-in">
      <section className="surface surface-pad">
        <SectionTitle eyebrow="Teacher dashboard" title="View student progress" description="A simple, explainable overview for classroom-style supervision." />

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Child</th>
                <th>Age Group</th>
                <th>Streak</th>
                <th>Completed Lessons</th>
                <th>Average Score</th>
              </tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id}>
                  <td>{student.name}</td>
                  <td>{student.ageGroup}</td>
                  <td>{student.learningStreak || 0}</td>
                  <td>{student.completedLessons || 0}</td>
                  <td>
                    <div style={{ display: 'grid', gap: '0.35rem' }}>
                      <span>{student.averageScore || 0}%</span>
                      <ProgressBar value={student.averageScore || 0} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!students.length && <div className="empty-state">No students available yet.</div>}
      </section>
    </div>
  );
}