
import { Message, Task } from '../types';

export const saveChatHistory = (userId: string, messages: Message[]) => {
  localStorage.setItem(`history_${userId}`, JSON.stringify(messages));
};

export const loadChatHistory = (userId: string): Message[] => {
  const data = localStorage.getItem(`history_${userId}`);
  return data ? JSON.parse(data) : [];
};

export const saveUserMemory = (userId: string, memory: string) => {
  localStorage.setItem(`memory_${userId}`, memory);
};

export const loadUserMemory = (userId: string): string => {
  return localStorage.getItem(`memory_${userId}`) || "لا توجد معلومات سابقة عن الطالب بعد.";
};

export const saveTasks = (userId: string, tasks: Task[]) => {
  localStorage.setItem(`tasks_${userId}`, JSON.stringify(tasks));
};

export const loadTasks = (userId: string): Task[] => {
  const data = localStorage.getItem(`tasks_${userId}`);
  return data ? JSON.parse(data) : [];
};

export const getUserId = () => {
  let uid = localStorage.getItem('dahih_uid');
  if (!uid) {
    uid = 'user_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('dahih_uid', uid);
  }
  return uid;
};
