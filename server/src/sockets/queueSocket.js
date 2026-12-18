import { Server } from 'socket.io';
import { env } from '../config/env.js';

export function createSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientOrigin,
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    socket.on('doctor:join', (doctorId) => {
      if (typeof doctorId === 'string' && doctorId.trim()) {
        socket.join(`doctor:${doctorId.trim()}`);
      }
    });

    socket.on('doctor:leave', (doctorId) => {
      if (typeof doctorId === 'string' && doctorId.trim()) {
        socket.leave(`doctor:${doctorId.trim()}`);
      }
    });
  });

  return io;
}

export function emitBoardUpdated(io, doctorId, board) {
  if (!io || !doctorId) return;
  io.to(`doctor:${doctorId.toString()}`).emit('queue:updated', board);
}
