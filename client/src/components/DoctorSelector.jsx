import { PauseCircle, Stethoscope } from 'lucide-react';

export function DoctorSelector({ doctors, selectedId, onSelect }) {
  if (!doctors.length) {
    return (
      <div className="card">
        <p className="muted" style={{ margin: 0 }}>
          No active doctors found. Ask an admin to add a doctor or run the seed script.
        </p>
      </div>
    );
  }

  return (
    <div className="grid-3">
      {doctors.map((doc) => {
        const isSelected = doc._id === selectedId;
        return (
          <button
            key={doc._id}
            type="button"
            className={`doctor-pill ${isSelected ? 'selected' : ''}`}
            onClick={() => onSelect(doc._id)}
          >
            <div className="row-between" style={{ marginBottom: 6 }}>
              <span className="row" style={{ gap: 6, fontWeight: 700 }}>
                <Stethoscope size={16} color="var(--primary)" />
                {doc.name}
              </span>
              {doc.isPaused && (
                <span className="badge badge-warning">
                  <PauseCircle size={12} /> Paused
                </span>
              )}
            </div>
            <div className="muted" style={{ fontSize: '0.86rem' }}>
              {doc.specialty} &bull; {doc.roomNumber}
            </div>
          </button>
        );
      })}
    </div>
  );
}
