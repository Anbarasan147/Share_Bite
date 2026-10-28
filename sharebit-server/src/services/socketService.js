let ioInstance = null;

export const initSocket = (io) => {
  ioInstance = io;

  io.on('connection', (socket) => {
    // Client can join a room for their user ID or claim ID
    socket.on('join', (room) => {
      if (room) {
        socket.join(room);
      }
    });

    socket.on('leave', (room) => {
      if (room) {
        socket.leave(room);
      }
    });

    socket.on('disconnect', () => {
      // Clean disconnect
    });
  });

  return ioInstance;
};

export const getIO = () => ioInstance;

export const emitToRoom = (room, event, data) => {
  if (ioInstance) {
    ioInstance.to(room).emit(event, data);
  }
};

export const broadcastEvent = (event, data) => {
  if (ioInstance) {
    ioInstance.emit(event, data);
  }
};
