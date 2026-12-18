import { AlertTriangle, Clock, Users } from 'lucide-react';

export function LiveQueueBoard({ board, loading }) {
  if (loading && !board) {
    return <div className="card">Loading live queue...</div>;
  }

  if (!board) {
    return <div className="card muted">Select a doctor to inspect their live queue.</div>;
  }

  const { doctor, current, waiting, completedCount, avgConsultationMinutes } = board;

  return (
    <div className="stack">
      {doctor.isPaused && (
        <div className="alert alert-warning">
          Consultations for <strong>{doctor.name}</strong> are temporarily paused (break/rounds).
        </div>
      )}

      <div className="grid-2">
        <div className="spotlight stack" style={{ justifyContent: 'space-between' }}>
          <div className="row-between">
            <span style={{ opacity: 0.9, fontWeight: 600, fontSize: '0.9rem' }}>
              NOW SERVING &bull; {doctor.roomNumber}
            </span>
            <span className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}>
              {doctor.name}
            </span>
          </div>

          {current ? (
            <div>
              <div className="token-huge">Token #{current.tokenNumber}</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 600, marginTop: 6 }}>
                {current.patientName}
              </div>
              <div className="row" style={{ marginTop: 8 }}>
                <span
                  className="badge"
                  style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}
                >
                  {current.entryType === 'appointment'
                    ? `Appointment (${current.slotTime})`
                    : 'Walk-in'}
                </span>
                {current.priority === 'emergency' && (
                  <span className="badge badge-danger">
                    <AlertTriangle size={12} /> Emergency
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div>
              <div className="token-huge">Idle</div>
              <div style={{ opacity: 0.9, marginTop: 4 }}>
                No patient currently inside the consultation room.
              </div>
            </div>
          )}
        </div>

        <div className="card stack" style={{ justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0 }}>Queue Snapshot</h3>
          <div className="grid-3">
            <div>
              <div className="muted" style={{ fontSize: '0.82rem' }}>
                Waiting
              </div>
              <div style={{ fontSize: '1.65rem', fontWeight: 700 }}>{waiting.length}</div>
            </div>
            <div>
              <div className="muted" style={{ fontSize: '0.82rem' }}>
                Avg Consult
              </div>
              <div style={{ fontSize: '1.65rem', fontWeight: 700 }}>
                {avgConsultationMinutes}m
              </div>
            </div>
            <div>
              <div className="muted" style={{ fontSize: '0.82rem' }}>
                Completed
              </div>
              <div style={{ fontSize: '1.65rem', fontWeight: 700 }}>{completedCount}</div>
            </div>
          </div>
          <div className="muted row" style={{ fontSize: '0.85rem' }}>
            <Clock size={15} />
            Estimated wait dynamically adjusts from today&apos;s completed consultations.
          </div>
        </div>
      </div>

      <div className="card stack">
        <div className="row-between">
          <h3 className="row" style={{ margin: 0 }}>
            <Users size={18} color="var(--primary)" />
            Up Next ({waiting.length})
          </h3>
          <span className="muted" style={{ fontSize: '0.85rem' }}>
            Date: {board.dateKey}
          </span>
        </div>

        {waiting.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>
            No patients waiting in queue right now.
          </p>
        ) : (
          <div className="stack" style={{ gap: 10 }}>
            {waiting.map((entry) => (
              <div key={entry._id} className="queue-item">
                <div className="row">
                  <span className="badge badge-primary" style={{ fontSize: '0.88rem' }}>
                    #{entry.tokenNumber}
                  </span>
                  <div>
                    <div style={{ fontWeight: 600 }}>{entry.patientName}</div>
                    <div className="muted" style={{ fontSize: '0.8rem' }}>
                      {entry.entryType === 'appointment'
                        ? `Appointment • ${entry.slotTime}`
                        : 'Walk-in'}
                    </div>
                  </div>
                  {entry.priority === 'emergency' && (
                    <span className="badge badge-danger">
                      <AlertTriangle size={12} /> Emergency
                    </span>
                  )}
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, color: 'var(--primary)' }}>
                    ~{entry.estimatedWaitMinutes} min
                  </div>
                  <div className="muted" style={{ fontSize: '0.78rem' }}>
                    Position {entry.position}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
