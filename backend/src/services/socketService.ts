import { Server } from 'socket.io';

class SocketService {
  private io: Server | null = null;

  setIO(io: Server) {
    this.io = io;
  }

  getIO(): Server {
    if (!this.io) {
      throw new Error('Socket.io not initialized');
    }
    return this.io;
  }

  emitToFleetManagers(event: string, data: any) {
    if (this.io) {
      this.io.to('fleet_managers').emit(event, data);
    }
  }

  emitToDriver(driverId: number, event: string, data: any) {
    if (this.io) {
      this.io.to(`driver_${driverId}`).emit(event, data);
    }
  }

  emitToAll(event: string, data: any) {
    if (this.io) {
      this.io.emit(event, data);
    }
  }
}

export const socketService = new SocketService();