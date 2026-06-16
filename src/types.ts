/**
 * Types shared between the React frontend and Express backend.
 */

export enum WhatsAppStatus {
  DISCONNECTED = "disconnected",
  CONNECTING = "connecting",
  CONNECTED = "connected",
}

export interface MessageLog {
  id: string;
  senderName: string;
  senderNumber: string;
  incomingText: string;
  outgoingResponse: string;
  status: "success" | "error" | "processing";
  timestamp: string;
}

export interface AgentConfig {
  systemPrompt: string;
  modelName: string;
  temperature?: number;
  maxOutputTokens?: number;
  supportEmail?: string;
  creatorName?: string;
  topP?: number;
  responseTone?: "standard" | "socratic" | "concise" | "academic_detailed";
  enableAutoSignature?: boolean;
  customHeader?: string;
  enableAutoCorrector?: boolean;
  bannedWords?: string;
}

export interface PairingResponse {
  success: boolean;
  code?: string;
  error?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
}
