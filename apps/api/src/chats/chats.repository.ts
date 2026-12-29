import type { CoachLevel, MessageType, UserRole } from "@mengbi/database";

export const CHATS_REPOSITORY = Symbol("CHATS_REPOSITORY");

export type ChatUserDto = {
  id: string;
  phone: string;
  role: UserRole;
  nickname: string | null;
  avatarUrl: string | null;
};

export type ChatCoachDto = {
  id: string;
  userId: string;
  displayName: string;
  level: CoachLevel;
  user: ChatUserDto;
};

export type ChatSessionDto = {
  id: string;
  studentId: string;
  student: ChatUserDto;
  coachId: string;
  coach: ChatCoachDto;
  lastMessage: string | null;
  lastMessageAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ChatMessageDto = {
  id: string;
  sessionId: string;
  senderId: string;
  sender: ChatUserDto;
  messageType: MessageType;
  content: string;
  relatedOrderId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type PublicChatCoachDto = {
  id: string;
  userId: string;
  displayName: string;
  verificationStatus: "approved";
  status: "online";
};

export type ChatsRepository = {
  findPublicCoachById(coachId: string): Promise<PublicChatCoachDto | null>;
  findSessionByParticipants(studentId: string, coachId: string): Promise<ChatSessionDto | null>;
  createSession(studentId: string, coachId: string): Promise<ChatSessionDto>;
  listSessionsForUser(userId: string, role: UserRole): Promise<ChatSessionDto[]>;
  findSessionById(id: string): Promise<ChatSessionDto | null>;
  listMessages(sessionId: string): Promise<ChatMessageDto[]>;
  createTextMessage(sessionId: string, senderId: string, content: string): Promise<ChatMessageDto>;
};
