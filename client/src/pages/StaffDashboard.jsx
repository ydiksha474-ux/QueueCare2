import {
  AlertTriangle,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  SkipForward,
  UserPlus,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { DoctorSelector } from '../components/DoctorSelector';
import { useDoctorBoard } from '../hooks/useDoctorBoard';
import { api } from '../services/api';

export function StaffDashboard() {
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [walkInForm, setWalkInForm] = useState({
    patientName: '',
    patientPhone: '',
    symptoms: '',
    priority: 'normal',
  });
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [busy, setBusy] = useState(false);

  const { board, setBoard, loading } = useDoctorBoard(selectedDoctorId);

  useEffect(() => {
    api.get('/doctors').then((res) => {
      const list = res.data.doctors || [];
      setDoctors(list);
      if (list.length) {
        setSelectedDoctorId(list[0]._id);
      }
    });
  }, []);

  async function runAction(fn, successMsg) {
    setFeedback({ type: '', text: '' });
    setBusy(true);
    try {
      await fn();
      if (successMsg) {
        setFeedback({ type: 'success', text: successMsg });
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Action failed.',
      });
    } finally {
      setBusy(false);
    }
  }

  function handleCallNext(completeCurrent = false) {
    runAction(async () => {
      const res = await api.post(`/queue/doctors/${selectedDoctorId}/call-next`, {
        completeCurrent,
      });
      setBoard(res.data.board);
    }, 'Queue updated.');
  }

  function handleTransition(entryId, status) {
    runAction(async () => {
      const res = await api.patch(`/queue/entries/${entryId}/status`, { status });
      setBoard(res.data.board);
    }, `Token marked as ${status.replace('_', ' ')}.`);
  }

  function handleToggleDoctor(field, nextValue) {
    runAction(async () => {
      const res = await api.patch(`/doctors/${selectedDoctorId}`, {
        [field]: nextValue,
      });
      setDoctors((prev) =>
        prev.map((d) => (d._id === selectedDoctorId ? res.data.doctor : d))
      );
      setBoard((prev) => (prev ? { ...prev, doctor: res.data.doctor } : prev));
    });
  }

  function handleAddWalkIn(e) {
    e.preventDefault();
    runAction(async () => {
      const res = await api.post('/queue/entries', {
        doctorId: selectedDoctorId,
        entryType: 'walkin',
        patientName: walkInForm.patientName,
        patientPhone: walkInForm.patientPhone,
        symptoms: walkInForm.symptoms,
        priority: walkInForm.priority,
      });
      setBoard(res.data.board);
      setWalkInForm({
        patientName: '',
        patientPhone: '',
        symptoms: '',
        priority: 'normal',
      });
    }, 'Walk-in patient added to queue.');
  }

  const current = board?.current;
  const waiting = board?.waiting || [];
  const skipped = board?.skipped || [];
  const doctor = board?.doctor;

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div>
        <h1 style={{ marginBottom: 4, fontSize: '1.5rem' }}>Staff / Doctor Queue Desk</h1>
        <p className="muted" style={{ margin: 0 }}>
          Control live consultations, handle emergencies, skip no-shows, and register walk-ins.
        </p>
      </div>

      <DoctorSelector
        doctors={doctors}
        selectedId={selectedDoctorId}
        onSelect={setSelectedDoctorId}
      />

      {feedback.text && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      {loading && !board ? (
        <div className="card">Loading queue desk...</div>
      ) : (
        board && (
          <>
            <div className="card row-between">
              <div className="row">
                <strong>{doctor.name}</strong>
                <span className="muted">{doctor.roomNumber}</span>
                <span className={`badge ${doctor.isPaused ? 'badge-warning' : 'badge-success'}`}>
                  {doctor.isPaused ? 'Paused' : 'Accepting Patients'}
                </span>
              </div>

              <div className="row">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={busy}
                  onClick={() => handleToggleDoctor('isPaused', !doctor.isPaused)}
                >
                  {doctor.isPaused ? <PlayCircle size={15} /> : <PauseCircle size={15} />}
                  {doctor.isPaused ? 'Resume Clinic' : 'Pause Clinic'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={busy}
                  onClick={() =>
                    handleToggleDoctor('isAcceptingWalkIns', !doctor.isAcceptingWalkIns)
                  }
                >
                  {doctor.isAcceptingWalkIns ? 'Disable Online Walk-ins' : 'Enable Online Walk-ins'}
                </button>
              </div>
            </div>

            <div className="grid-2" style={{ alignItems: 'start' }}>
              <div className="card stack">
                <div className="row-between">
                  <h3 style={{ margin: 0 }}>Current Consultation</h3>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={busy || waiting.length === 0}
                    onClick={() => handleCallNext(Boolean(current))}
                  >
                    {current ? 'Complete & Call Next' : 'Call Next Patient'}
                  </button>
                </div>

                {current ? (
                  <div className="stack" style={{ background: 'var(--surface-muted)', padding: 16, borderRadius: 10 }}>
                    <div className="row-between">
                      <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--primary)' }}>
                        Token #{current.tokenNumber}
                      </span>
                      {current.priority === 'emergency' && (
                        <span className="badge badge-danger">
                          <AlertTriangle size={12} /> Emergency
                        </span>
                      )}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>
                      {current.patientName}
                    </div>
                    {current.symptoms && (
                      <div className="muted" style={{ fontSize: '0.88rem' }}>
                        Symptoms: {current.symptoms}
                      </div>
                    )}
                    <div className="row">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={busy}
                        onClick={() => handleTransition(current._id, 'completed')}
                      >
                        <CheckCircle2 size={15} /> Mark Completed
                      </button>
                      <button
                        type="button"
                        className="btn btn-warning btn-sm"
                        disabled={busy}
                        onClick={() => handleTransition(current._id, 'skipped')}
                      >
                        <SkipForward size={15} /> Skip (No-Show)
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="muted" style={{ margin: 0 }}>
                    Room is currently free. Click &ldquo;Call Next Patient&rdquo; when ready.
                  </p>
                )}

                <hr style={{ border: 0, borderTop: '1px solid var(--border)', width: '100%' }} />

                <h4 style={{ margin: 0 }}>Waiting List ({waiting.length})</h4>
                {waiting.length === 0 ? (
                  <p className="muted" style={{ margin: 0 }}>
                    Queue is empty.
                  </p>
                ) : (
                  <div className="stack" style={{ gap: 8 }}>
                    {waiting.map((entry) => (
                      <div key={entry._id} className="queue-item">
                        <div>
                          <div className="row" style={{ gap: 6 }}>
                            <span className="badge badge-primary">#{entry.tokenNumber}</span>
                            <strong>{entry.patientName}</strong>
                            {entry.priority === 'emergency' && (
                              <span className="badge badge-danger">Emergency</span>
                            )}
                          </div>
                          <div className="muted" style={{ fontSize: '0.8rem' }}>
                            {entry.entryType === 'appointment'
                              ? `Slot ${entry.slotTime}`
                              : 'Walk-in'}
                            {entry.symptoms ? ` • ${entry.symptoms}` : ''}
                          </div>
                        </div>

                        <div className="row">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={busy}
                            onClick={() => handleTransition(entry._id, 'skipped')}
                          >
                            Skip
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {skipped.length > 0 && (
                  <>
                    <h4 style={{ margin: '8px 0 0' }}>Skipped ({skipped.length})</h4>
                    <div className="stack" style={{ gap: 8 }}>
                      {skipped.map((entry) => (
                        <div key={entry._id} className="queue-item">
                          <div>
                            <strong>
                              #{entry.tokenNumber} {entry.patientName}
                            </strong>
                          </div>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            disabled={busy}
                            onClick={() => handleTransition(entry._id, 'waiting')}
                          >
                            <RotateCcw size={14} /> Re-queue
                          </button>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <form onSubmit={handleAddWalkIn} className="card stack">
                <h3 className="row" style={{ margin: 0 }}>
                  <UserPlus size={18} color="var(--primary)" />
                  Quick Walk-In Registration
                </h3>
                <div>
                  <label className="label">Patient Name</label>
                  <input
                    className="input"
                    required
                    minLength={2}
                    value={walkInForm.patientName}
                    onChange={(e) =>
                      setWalkInForm({ ...walkInForm, patientName: e.target.value })
                    }
                    placeholder="Walk-in patient full name"
                  />
                </div>
                <div>
                  <label className="label">Phone (Optional)</label>
                  <input
                    className="input"
                    value={walkInForm.patientPhone}
                    onChange={(e) =>
                      setWalkInForm({ ...walkInForm, patientPhone: e.target.value })
                    }
                    placeholder="Mobile number"
                  />
                </div>
                <div>
                  <label className="label">Priority</label>
                  <select
                    className="select"
                    value={walkInForm.priority}
                    onChange={(e) =>
                      setWalkInForm({ ...walkInForm, priority: e.target.value })
                    }
                  >
                    <option value="normal">Normal Walk-In</option>
                    <option value="emergency">Emergency (Moves to Front)</option>
                  </select>
                </div>
                <div>
                  <label className="label">Notes / Symptoms</label>
                  <input
                    className="input"
                    value={walkInForm.symptoms}
                    onChange={(e) =>
                      setWalkInForm({ ...walkInForm, symptoms: e.target.value })
                    }
                    placeholder="Brief note"
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  Issue Walk-In Token
                </button>
              </form>
            </div>
          </>
        )
      )}
    </div>
  );
}
