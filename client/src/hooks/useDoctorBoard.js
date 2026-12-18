import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import { socket } from '../services/socket';

export function useDoctorBoard(doctorId) {
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchBoard = useCallback(async () => {
    if (!doctorId) {
      setBoard(null);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/queue/board/${doctorId}`);
      setBoard(res.data.board);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load queue board.');
    } finally {
      setLoading(false);
    }
  }, [doctorId]);

  useEffect(() => {
    fetchBoard();
  }, [fetchBoard]);

  useEffect(() => {
    if (!doctorId) return undefined;

    socket.emit('doctor:join', doctorId);
    const handleUpdate = (updatedBoard) => {
      if (updatedBoard?.doctor?._id === doctorId) {
        setBoard(updatedBoard);
      }
    };
    socket.on('queue:updated', handleUpdate);

    return () => {
      socket.emit('doctor:leave', doctorId);
      socket.off('queue:updated', handleUpdate);
    };
  }, [doctorId]);

  return { board, setBoard, loading, error, refetch: fetchBoard };
}
