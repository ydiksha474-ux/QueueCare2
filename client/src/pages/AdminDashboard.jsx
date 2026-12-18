import { BarChart3, PlusCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';

export function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [form, setForm] = useState({
    name: '',
    specialty: '',
    roomNumber: '',
    consultationAvgMinutes: 10,
    startTime: '09:00',
    endTime: '17:00',
    slotDurationMinutes: 15,
  });
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadData = useCallback(async () => {
    const [analyticsRes, doctorsRes] = await Promise.all([
      api.get('/analytics/daily'),
      api.get('/doctors?includeInactive=true'),
    ]);
    setAnalytics(analyticsRes.data.analytics);
    setDoctors(doctorsRes.data.doctors || []);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleAddDoctor(e) {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    try {
      await api.post('/doctors', {
        name: form.name,
        specialty: form.specialty,
        roomNumber: form.roomNumber,
        consultationAvgMinutes: Number(form.consultationAvgMinutes),
        workingHours: {
          startTime: form.startTime,
          endTime: form.endTime,
          slotDurationMinutes: Number(form.slotDurationMinutes),
        },
      });
      setForm({
        name: '',
        specialty: '',
        roomNumber: '',
        consultationAvgMinutes: 10,
        startTime: '09:00',
        endTime: '17:00',
        slotDurationMinutes: 15,
      });
      setFeedback({ type: 'success', text: 'Doctor added successfully.' });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to add doctor.',
      });
    }
  }

  const maxHourly = Math.max(1, ...(analytics?.hourlyLoad || []).map((h) => h.count));

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div className="row-between">
        <div>
          <h1 style={{ marginBottom: 4, fontSize: '1.5rem' }}>Clinic Admin &amp; Analytics</h1>
          <p className="muted" style={{ margin: 0 }}>
            Real-time daily throughput aggregated via MongoDB pipelines.
          </p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={loadData}>
          Refresh Metrics
        </button>
      </div>

      {analytics && (
        <>
          <div className="grid-4">
            <div className="card">
              <div className="muted" style={{ fontSize: '0.85rem' }}>Total Visits Today</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{analytics.totalVisits}</div>
            </div>
            <div className="card">
              <div className="muted" style={{ fontSize: '0.85rem' }}>Avg Wait Time</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{analytics.avgWaitMinutes}m</div>
            </div>
            <div className="card">
              <div className="muted" style={{ fontSize: '0.85rem' }}>Avg Consultation</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>
                {analytics.avgConsultMinutes}m
              </div>
            </div>
            <div className="card">
              <div className="muted" style={{ fontSize: '0.85rem' }}>Active Doctors</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 800 }}>{analytics.totalDoctors}</div>
            </div>
          </div>

          <div className="grid-2" style={{ alignItems: 'start' }}>
            <div className="card stack">
              <h3 className="row" style={{ margin: 0 }}>
                <BarChart3 size={18} color="var(--primary)" />
                Hourly Check-In Load
              </h3>
              {analytics.hourlyLoad.length === 0 ? (
                <p className="muted" style={{ margin: 0 }}>No check-ins recorded today.</p>
              ) : (
                <div className="stack" style={{ gap: 10 }}>
                  {analytics.hourlyLoad.map((row) => (
                    <div key={row.hour} className="row" style={{ gap: 12 }}>
                      <span style={{ width: 52, fontSize: '0.85rem', fontWeight: 600 }}>
                        {row.hour}
                      </span>
                      <div
                        style={{
                          flex: 1,
                          height: 12,
                          background: '#e2e8f0',
                          borderRadius: 999,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${(row.count / maxHourly) * 100}%`,
                            height: '100%',
                            background: 'var(--primary)',
                          }}
                        />
                      </div>
                      <span style={{ width: 28, textAlign: 'right', fontWeight: 700 }}>
                        {row.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleAddDoctor} className="card stack">
              <h3 className="row" style={{ margin: 0 }}>
                <PlusCircle size={18} color="var(--primary)" />
                Add New Doctor
              </h3>

              {feedback.text && (
                <div
                  className={`alert ${
                    feedback.type === 'error' ? 'alert-error' : 'alert-success'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <div>
                <label className="label">Doctor Name</label>
                <input
                  className="input"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Dr. Vikram Rao"
                />
              </div>
              <div className="grid-2">
                <div>
                  <label className="label">Specialty</label>
                  <input
                    className="input"
                    required
                    value={form.specialty}
                    onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                    placeholder="Cardiology"
                  />
                </div>
                <div>
                  <label className="label">Room Number</label>
                  <input
                    className="input"
                    required
                    value={form.roomNumber}
                    onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
                    placeholder="Room 205"
                  />
                </div>
              </div>

              <div className="grid-3">
                <div>
                  <label className="label">Start (24h)</label>
                  <input
                    className="input"
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">End (24h)</label>
                  <input
                    className="input"
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Slot (min)</label>
                  <input
                    type="number"
                    className="input"
                    min={5}
                    max={60}
                    value={form.slotDurationMinutes}
                    onChange={(e) =>
                      setForm({ ...form, slotDurationMinutes: e.target.value })
                    }
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary">
                Create Doctor Profile
              </button>
            </form>
          </div>

          <div className="card stack">
            <h3 style={{ margin: 0 }}>Doctor Throughput Today</h3>
            <div style={{ overflowX: 'auto' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Doctor</th>
                    <th>Specialty</th>
                    <th>Room</th>
                    <th>Hours</th>
                    <th>Total Today</th>
                    <th>Completed</th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((doc) => {
                    const stats = analytics.doctorBreakdown.find(
                      (b) => b.doctorId === doc._id
                    );
                    return (
                      <tr key={doc._id}>
                        <td><strong>{doc.name}</strong></td>
                        <td>{doc.specialty}</td>
                        <td>{doc.roomNumber}</td>
                        <td>
                          {doc.workingHours?.startTime} – {doc.workingHours?.endTime}
                        </td>
                        <td>{stats?.total || 0}</td>
                        <td>{stats?.completed || 0}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
