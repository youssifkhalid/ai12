
export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  image?: string;
  video?: string;
  timestamp: number;
  groundingLinks?: Array<{ title: string; uri: string }>;
  isThinking?: boolean;
}

export type AspectRatio = "1:1" | "3:4" | "4:3" | "9:16" | "16:9";
export type ImageSize = "1K" | "2K" | "4K";

export interface GenerationSettings {
  aspectRatio: AspectRatio;
  imageSize: ImageSize;
}

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  deadline?: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  points: number;
}
