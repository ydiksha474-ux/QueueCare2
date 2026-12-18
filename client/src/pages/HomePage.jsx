import { ArrowRight, CalendarClock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { DoctorSelector } from '../components/DoctorSelector';
import { LiveQueueBoard } from '../components/LiveQueueBoard';
import { useAuth } from '../context/AuthContext';
import { useDoctorBoard } from '../hooks/useDoctorBoard';
import { api } from '../services/api';

export function HomePage() {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const { board, loading, error } = useDoctorBoard(selectedDoctorId);

  useEffect(() => {
    api.get('/doctors').then((res) => {
      const list = res.data.doctors || [];
      setDoctors(list);
      if (list.length > 0) {
        setSelectedDoctorId(list[0]._id);
      }
    });
  }, []);

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div className="card row-between">
        <div>
          <h1 style={{ marginBottom: 6, fontSize: '1.55rem' }}>
            Live Clinic Waiting Room Board
          </h1>
          <p className="muted" style={{ margin: 0 }}>
            Real-time token tracking, dynamic wait times, and conflict-free appointment slots.
          </p>
        </div>

        <Link
          to={user ? '/patient' : '/auth'}
          className="btn btn-primary"
        >
          <CalendarClock size={17} />
          {user ? 'Book Slot / Join Queue' : 'Sign In to Join Queue'}
          <ArrowRight size={16} />
        </Link>
      </div>

      <DoctorSelector
        doctors={doctors}
        selectedId={selectedDoctorId}
        onSelect={setSelectedDoctorId}
      />

      {error && <div className="alert alert-error">{error}</div>}
      <LiveQueueBoard board={board} loading={loading} />
    </div>
  );
}
