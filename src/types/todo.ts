export type AgeGroup = 'kids' | 'teens' | 'adults' | 'seniors';

export type Priority = 'low' | 'med' | 'high';

export type FilterMode = 'all' | 'active' | 'done';

export type AppTab = 'tasks' | 'calendar' | 'review' | 'study';

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface TodoItem {
  id: string;
  title: string;
  notes?: string;
  priority: Priority;
  tag: string;
  done: boolean;
  createdAt: number;
  completedAt?: number;
  dueDate?: string; // YYYY-MM-DD (local)
  dueTime?: string;
  notificationId?: string;
  subtasks: Subtask[];
}
