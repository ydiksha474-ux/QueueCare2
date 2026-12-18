/**
 * Returns YYYY-MM-DD in local time for a given Date.
 */
export function toDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseMinutes(hhmm) {
  const [hours, minutes] = hhmm.split(':').map(Number);
  return hours * 60 + minutes;
}

function formatMinutes(totalMinutes) {
  const hours = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const minutes = String(totalMinutes % 60).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Generates discrete HH:MM appointment slots within a doctor's working hours.
 */
export function generateSlots(workingHours = {}) {
  const startTime = workingHours.startTime || '09:00';
  const endTime = workingHours.endTime || '17:00';
  const step = Number(workingHours.slotDurationMinutes) || 15;

  const start = parseMinutes(startTime);
  const end = parseMinutes(endTime);
  if (!Number.isFinite(start) || !Number.isFinite(end) || step <= 0 || start >= end) {
    return [];
  }

  const slots = [];
  for (let current = start; current + step <= end; current += step) {
    slots.push(formatMinutes(current));
  }
  return slots;
}
