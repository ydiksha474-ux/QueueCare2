import { CalendarCheck, Ticket, XCircle } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DoctorSelector } from '../components/DoctorSelector';
import { LiveQueueBoard } from '../components/LiveQueueBoard';
import { useDoctorBoard } from '../hooks/useDoctorBoard';
import { api } from '../services/api';

const STATUS_BADGE = {
  waiting: 'badge-primary',
  in_consultation: 'badge-success',
  completed: 'badge-muted',
  skipped: 'badge-warning',
  cancelled: 'badge-danger',
};

export function PatientDashboard() {
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [entryType, setEntryType] = useState('walkin');
  const [slotTime, setSlotTime] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [myEntries, setMyEntries] = useState([]);
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);

  const { board, setBoard, loading } = useDoctorBoard(selectedDoctorId);

  const loadInitialData = useCallback(async () => {
    const [docsRes, entriesRes] = await Promise.all([
      api.get('/doctors'),
      api.get('/queue/my-entries'),
    ]);
    const list = docsRes.data.doctors || [];
    setDoctors(list);
    setSelectedDoctorId((prev) => prev || list[0]?._id || '');
    setMyEntries(entriesRes.data.entries || []);
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const activeEntryForSelectedDoctor = useMemo(() => {
    if (!board) return null;
    const allActiveIds = new Set([
      ...(board.current ? [board.current._id] : []),
      ...board.waiting.map((w) => w._id),
    ]);
    const matched = myEntries.find((e) => allActiveIds.has(e._id));
    if (!matched) return null;
    const waitingMatch = board.waiting.find((w) => w._id === matched._id);
    return waitingMatch || (board.current?._id === matched._id ? board.current : matched);
  }, [board, myEntries]);

  async function handleJoinOrBook(e) {
    e.preventDefault();
    if (!selectedDoctorId) return;
    setFeedback({ type: '', text: '' });
    setSubmitting(true);

    try {
      const payload = {
        doctorId: selectedDoctorId,
        entryType,
        symptoms,
        ...(entryType === 'appointment' ? { slotTime } : {}),
      };
      const res = await api.post('/queue/entries', payload);
      setBoard(res.data.board);
      setSymptoms('');
      setSlotTime('');
      setFeedback({
        type: 'success',
        text: `Confirmed! Your Token #${res.data.entry.tokenNumber} has been issued.`,
      });
      const entriesRes = await api.get('/queue/my-entries');
      setMyEntries(entriesRes.data.entries || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not complete request.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(entryId) {
    setFeedback({ type: '', text: '' });
    try {
      const res = await api.patch(`/queue/entries/${entryId}/status`, {
        status: 'cancelled',
      });
      if (res.data.board) {
        setBoard(res.data.board);
      }
      const entriesRes = await api.get('/queue/my-entries');
      setMyEntries(entriesRes.data.entries || []);
      setFeedback({ type: 'success', text: 'Queue entry cancelled.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Unable to cancel entry.',
      });
    }
  }

  return (
    <div className="stack" style={{ gap: 22 }}>
      <div>
        <h1 style={{ marginBottom: 4, fontSize: '1.5rem' }}>Patient Queue &amp; Booking</h1>
        <p className="muted" style={{ margin: 0 }}>
          Choose a doctor to join the live walk-in queue or reserve an appointment slot.
        </p>
      </div>

      <DoctorSelector
        doctors={doctors}
        selectedId={selectedDoctorId}
        onSelect={(id) => {
          setSelectedDoctorId(id);
          setSlotTime('');
          setFeedback({ type: '', text: '' });
        }}
      />

      {feedback.text && (
        <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {feedback.text}
        </div>
      )}

      {activeEntryForSelectedDoctor && (
        <div className="card row-between" style={{ borderColor: 'var(--primary)' }}>
          <div className="row" style={{ gap: 14 }}>
            <span className="badge badge-primary" style={{ fontSize: '1.05rem', padding: '8px 14px' }}>
              <Ticket size={16} /> Your Token #{activeEntryForSelectedDoctor.tokenNumber}
            </span>
            <div>
              <div style={{ fontWeight: 700 }}>
                Status:{' '}
                {activeEntryForSelectedDoctor.status === 'in_consultation'
                  ? 'Please enter consultation room now!'
                  : `Waiting at Position ${activeEntryForSelectedDoctor.position ?? '-'}`}
              </div>
              {activeEntryForSelectedDoctor.status === 'waiting' && (
                <div className="muted" style={{ fontSize: '0.88rem' }}>
                  Estimated wait: ~{activeEntryForSelectedDoctor.estimatedWaitMinutes} min
                </div>
              )}
            </div>
          </div>

          {activeEntryForSelectedDoctor.status === 'waiting' && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => handleCancel(activeEntryForSelectedDoctor._id)}
            >
              <XCircle size={15} /> Cancel Token
            </button>
          )}
        </div>
      )}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <form onSubmit={handleJoinOrBook} className="card stack">
          <h3 className="row" style={{ margin: 0 }}>
            <CalendarCheck size={18} color="var(--primary)" />
            Get a Token / Book Slot
          </h3>

          <div className="row">
            <button
              type="button"
              className={`btn btn-sm ${entryType === 'walkin' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setEntryType('walkin')}
            >
              Live Walk-In Queue
            </button>
            <button
              type="button"
              className={`btn btn-sm ${entryType === 'appointment' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setEntryType('appointment')}
            >
              Book Time Slot
            </button>
          </div>

          {entryType === 'appointment' && (
            <div>
              <label className="label">Available Slots Today</label>
              <div className="slot-grid">
                {(board?.slots || []).map((slot) => (
                  <button
                    key={slot.time}
                    type="button"
                    disabled={!slot.available}
                    className={`slot-btn ${slotTime === slot.time ? 'selected' : ''}`}
                    onClick={() => setSlotTime(slot.time)}
                  >
                    {slot.time}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="label">Symptoms / Reason for Visit (Optional)</label>
            <textarea
              className="textarea"
              rows={2}
              maxLength={300}
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder="e.g. Fever since 2 days, routine follow-up"
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting || (entryType === 'appointment' && !slotTime)}
          >
            {submitting
              ? 'Processing...'
              : entryType === 'walkin'
                ? 'Join Walk-In Queue'
                : `Confirm Slot ${slotTime || ''}`}
          </button>
        </form>

        <div className="card stack">
          <h3 style={{ margin: 0 }}>My Recent Visits &amp; Tokens</h3>
          {myEntries.length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              You haven&apos;t joined any queues yet.
            </p>
          ) : (
            <div className="stack" style={{ gap: 10 }}>
              {myEntries.slice(0, 6).map((item) => (
                <div key={item._id} className="queue-item">
                  <div>
                    <div style={{ fontWeight: 600 }}>
                      Token #{item.tokenNumber} &bull; {item.doctorId?.name || 'Doctor'}
                    </div>
                    <div className="muted" style={{ fontSize: '0.82rem' }}>
                      {item.dateKey} &bull;{' '}
                      {item.entryType === 'appointment'
                        ? `Slot ${item.slotTime}`
                        : 'Walk-in'}
                    </div>
                  </div>

                  <div className="row">
                    <span className={`badge ${STATUS_BADGE[item.status] || 'badge-muted'}`}>
                      {item.status.replace('_', ' ')}
                    </span>
                    {item.status === 'waiting' && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => handleCancel(item._id)}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <LiveQueueBoard board={board} loading={loading} />
    </div>
  );
}
