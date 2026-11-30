import { Injectable } from '@nestjs/common';
import { RealtimeGateway } from './realtime.gateway';
import { ADMIN_BROADCAST_ROOM, userRoom } from '@crmpro/shared/realtime';

export interface RealtimePayload {
  event: string;
  data: unknown;
}

@Injectable()
export class RealtimeService {
  constructor(private readonly gateway: RealtimeGateway) {}

  notifyUser(userId: string, payload: RealtimePayload) {
    this.gateway.server.to(userRoom(userId)).emit(payload.event, payload.data);
  }

  notifyAdmins(payload: RealtimePayload) {
    this.gateway.server
      .to(ADMIN_BROADCAST_ROOM)
      .emit(payload.event, payload.data);
  }
}
