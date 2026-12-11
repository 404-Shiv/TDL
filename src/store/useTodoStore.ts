import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { addDaysToKey, isValidDateKey, toLocalDateKey } from '../utils/date.ts';
import type { AgeGroup, FilterMode, Priority, Subtask, TodoItem } from '../types/todo';

const STORAGE_KEY = 'tdl.state.v1';

interface PersistedState {
  version: 1;
  ageGroup: AgeGroup;
  hasOnboarded: boolean;
  waterReminderEnabled?: boolean;
  studyLockUntil?: number | null;
  studyMinutes?: number;
  studySessionsCompleted?: number;
  allowCallsInStudy?: boolean;
  allowWhatsAppInStudy?: boolean;
  tasks: TodoItem[];
  completedCountTotal: number;
}

interface TodoStore {
  ageGroup: AgeGroup;
  hasOnboarded: boolean;
  waterReminderEnabled: boolean;
  studyLockUntil: number | null;
  studyMinutes: number;
  studySessionsCompleted: number;
  allowCallsInStudy: boolean;
  allowWhatsAppInStudy: boolean;
  filter: FilterMode;
  selectedDate: string;
  tasks: TodoItem[];
  completedCountTotal: number;
  lastDeleted: { item: TodoItem; index: number } | null;
  hydrated: boolean;

  hydrate: () => Promise<void>;
  setAgeGroup: (ageGroup: AgeGroup, markOnboarded?: boolean) => void;
  setWaterReminderEnabled: (enabled: boolean) => void;
  setStudyMinutes: (minutes: number) => void;
  startStudyLock: (minutes?: number) => number;
  endStudyLock: (completed: boolean) => void;
  setStudyExceptions: (patch: { allowCallsInStudy?: boolean; allowWhatsAppInStudy?: boolean }) => void;
  setFilter: (filter: FilterMode) => void;
  setSelectedDate: (dateKey: string) => void;
  addTask: (input: {
    title: string;
    priority?: Priority;
    tag?: string;
    notes?: string;
    dueDate?: string;
    dueTime?: string;
  }) => TodoItem | null;
  toggleTask: (id: string) => boolean;
  deleteTask: (id: string) => void;
  undoDelete: () => void;
  dismissUndo: () => void;
  updateTask: (id: string, patch: Partial<Omit<TodoItem, 'id' | 'createdAt'>>) => void;
  addSubtask: (taskId: string, title: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  deleteSubtask: (taskId: string, subtaskId: string) => void;
  clearCompleted: () => void;
}

const makeId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const TODAY_KEY = toLocalDateKey();

const INITIAL_TASKS: TodoItem[] = [
  {
    id: 'seed-1',
    title: 'Review today’s priorities',
    priority: 'high',
    tag: 'focus',
    done: false,
    createdAt: Date.now() - 3600_000,
    dueDate: TODAY_KEY,
    dueTime: '09:30',
    subtasks: [
      { id: 'sub-1', title: 'Pick top 1 task', done: true },
      { id: 'sub-2', title: 'Block 30 mins', done: false },
    ],
  },
  {
    id: 'seed-2',
    title: 'Drink a glass of water',
    priority: 'low',
    tag: 'health',
    done: false,
    createdAt: Date.now() - 1800_000,
    dueDate: TODAY_KEY,
    subtasks: [],
  },
  {
    id: 'seed-3',
    title: 'Organize workspace desk',
    priority: 'med',
    tag: 'home',
    done: true,
    createdAt: Date.now() - 7200_000,
    completedAt: Date.now() - 1200_000,
    dueDate: TODAY_KEY,
    subtasks: [],
  },
  {
    id: 'seed-4',
    title: 'Plan tomorrow’s top 3 goals',
    priority: 'med',
    tag: 'focus',
    done: false,
    createdAt: Date.now() - 900_000,
    dueDate: addDaysToKey(TODAY_KEY, 1),
    subtasks: [],
  },
];

let persistTimer: ReturnType<typeof setTimeout> | null = null;

function schedulePersist(state: PersistedState) {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {
      // Ignore storage write errors in restricted environments
    });
  }, 120);
}

function toPersisted(
  s: Pick<
    TodoStore,
    | 'ageGroup'
    | 'hasOnboarded'
    | 'waterReminderEnabled'
    | 'studyLockUntil'
    | 'studyMinutes'
    | 'studySessionsCompleted'
    | 'allowCallsInStudy'
    | 'allowWhatsAppInStudy'
    | 'tasks'
    | 'completedCountTotal'
  >
): PersistedState {
  return {
    version: 1,
    ageGroup: s.ageGroup,
    hasOnboarded: s.hasOnboarded,
    waterReminderEnabled: s.waterReminderEnabled,
    studyLockUntil: s.studyLockUntil,
    studyMinutes: s.studyMinutes,
    studySessionsCompleted: s.studySessionsCompleted,
    allowCallsInStudy: s.allowCallsInStudy,
    allowWhatsAppInStudy: s.allowWhatsAppInStudy,
    tasks: s.tasks,
    completedCountTotal: s.completedCountTotal,
  };
}

function isValidAgeGroup(val: unknown): val is AgeGroup {
  return val === 'kids' || val === 'teens' || val === 'adults' || val === 'seniors';
}

function isValidPriority(val: unknown): val is Priority {
  return val === 'low' || val === 'med' || val === 'high';
}

function sanitizeSubtask(raw: unknown): Subtask | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id.trim()) return null;
  if (typeof obj.title !== 'string' || !obj.title.trim()) return null;
  return {
    id: obj.id,
    title: obj.title,
    done: typeof obj.done === 'boolean' ? obj.done : Boolean(obj.done),
  };
}

function sanitizeTodoItem(raw: unknown): TodoItem | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id.trim()) return null;
  if (typeof obj.title !== 'string' || !obj.title.trim()) return null;

  const subtasks = Array.isArray(obj.subtasks)
    ? obj.subtasks.map(sanitizeSubtask).filter((s): s is Subtask => s !== null)
    : [];

  return {
    id: obj.id,
    title: obj.title,
    notes: typeof obj.notes === 'string' ? obj.notes : undefined,
    priority: isValidPriority(obj.priority) ? obj.priority : 'med',
    tag: typeof obj.tag === 'string' && obj.tag.trim() ? obj.tag.trim() : 'general',
    done: typeof obj.done === 'boolean' ? obj.done : Boolean(obj.done),
    createdAt:
      typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt)
        ? obj.createdAt
        : Date.now(),
    completedAt:
      typeof obj.completedAt === 'number' && Number.isFinite(obj.completedAt)
        ? obj.completedAt
        : undefined,
    dueDate: isValidDateKey(obj.dueDate) ? obj.dueDate : undefined,
    dueTime: typeof obj.dueTime === 'string' ? obj.dueTime : undefined,
    subtasks,
  };
}

export const useTodoStore = create<TodoStore>((set, get) => ({
  ageGroup: 'adults',
  hasOnboarded: false,
  waterReminderEnabled: true,
  studyLockUntil: null,
  studyMinutes: 60,
  studySessionsCompleted: 0,
  allowCallsInStudy: true,
  allowWhatsAppInStudy: true,
  filter: 'all',
  selectedDate: TODAY_KEY,
  tasks: INITIAL_TASKS,
  completedCountTotal: 1,
  lastDeleted: null,
  hydrated: false,

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (!raw) {
        set({ hydrated: true });
        return;
      }
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed && parsed.version === 1 && Array.isArray(parsed.tasks)) {
        const tasks = parsed.tasks
          .map(sanitizeTodoItem)
          .filter((t): t is TodoItem => t !== null);
        set({
          ageGroup: isValidAgeGroup(parsed.ageGroup) ? parsed.ageGroup : 'adults',
          hasOnboarded: Boolean(parsed.hasOnboarded),
          waterReminderEnabled:
            typeof parsed.waterReminderEnabled === 'boolean' ? parsed.waterReminderEnabled : true,
          studyLockUntil:
            typeof parsed.studyLockUntil === 'number' && parsed.studyLockUntil > Date.now()
              ? parsed.studyLockUntil
              : null,
          studyMinutes:
            typeof parsed.studyMinutes === 'number' && parsed.studyMinutes >= 1 && parsed.studyMinutes <= 1440
              ? parsed.studyMinutes
              : 60,
          studySessionsCompleted:
            typeof parsed.studySessionsCompleted === 'number' && parsed.studySessionsCompleted >= 0
              ? parsed.studySessionsCompleted
              : 0,
          allowCallsInStudy:
            typeof parsed.allowCallsInStudy === 'boolean' ? parsed.allowCallsInStudy : true,
          allowWhatsAppInStudy:
            typeof parsed.allowWhatsAppInStudy === 'boolean' ? parsed.allowWhatsAppInStudy : true,
          tasks,
          completedCountTotal:
            typeof parsed.completedCountTotal === 'number' &&
            Number.isFinite(parsed.completedCountTotal)
              ? Math.max(0, parsed.completedCountTotal)
              : 0,
          hydrated: true,
        });
        return;
      }
    } catch {
      // Fallback to initial state if storage is corrupted
    }
    set({ hydrated: true });
  },

  setAgeGroup: (ageGroup, markOnboarded = true) => {
    set((state) => {
      const next = {
        ageGroup,
        hasOnboarded: markOnboarded ? true : state.hasOnboarded,
      };
      schedulePersist(toPersisted({ ...state, ...next }));
      return next;
    });
  },

  setWaterReminderEnabled: (enabled) => {
    set((state) => {
      const next = { waterReminderEnabled: enabled };
      schedulePersist(toPersisted({ ...state, ...next }));
      return next;
    });
  },

  setStudyMinutes: (minutes) => {
    const clamped = Math.max(1, Math.min(1440, Math.round(minutes)));
    set((state) => {
      const next = { studyMinutes: clamped };
      schedulePersist(toPersisted({ ...state, ...next }));
      return next;
    });
  },

  startStudyLock: (minutes) => {
    const duration = Math.max(1, Math.min(1440, Math.round(minutes ?? get().studyMinutes)));
    const lockUntil = Date.now() + duration * 60_000;
    set((state) => {
      const next = { studyMinutes: duration, studyLockUntil: lockUntil };
      schedulePersist(toPersisted({ ...state, ...next }));
      return next;
    });
    return lockUntil;
  },

  endStudyLock: (completed) => {
    set((state) => {
      const next = {
        studyLockUntil: null,
        studySessionsCompleted: completed
          ? state.studySessionsCompleted + 1
          : state.studySessionsCompleted,
      };
      schedulePersist(toPersisted({ ...state, ...next }));
      return next;
    });
  },

  setStudyExceptions: (patch) => {
    set((state) => {
      const next = {
        allowCallsInStudy: patch.allowCallsInStudy ?? state.allowCallsInStudy,
        allowWhatsAppInStudy: patch.allowWhatsAppInStudy ?? state.allowWhatsAppInStudy,
      };
      schedulePersist(toPersisted({ ...state, ...next }));
      return next;
    });
  },

  setFilter: (filter) => set({ filter }),

  setSelectedDate: (dateKey) => {
    if (isValidDateKey(dateKey)) {
      set({ selectedDate: dateKey });
    }
  },

  addTask: ({ title, priority = 'med', tag = 'general', notes, dueDate, dueTime }) => {
    const trimmed = title.trim();
    if (!trimmed) return null;

    const resolvedDueDate = isValidDateKey(dueDate) ? dueDate : get().selectedDate;

    const item: TodoItem = {
      id: makeId(),
      title: trimmed,
      notes: notes?.trim() || undefined,
      priority,
      tag: tag.trim().toLowerCase() || 'general',
      done: false,
      createdAt: Date.now(),
      dueDate: resolvedDueDate,
      dueTime: dueTime?.trim() || undefined,
      subtasks: [],
    };

    set((state) => {
      const tasks = [item, ...state.tasks];
      schedulePersist(toPersisted({ ...state, tasks }));
      return { tasks };
    });

    return item;
  },

  toggleTask: (id) => {
    let becameDone = false;
    set((state) => {
      let completedCountTotal = state.completedCountTotal;
      const tasks = state.tasks.map((t) => {
        if (t.id !== id) return t;
        const done = !t.done;
        becameDone = done;
        if (done) {
          completedCountTotal += 1;
        } else {
          completedCountTotal = Math.max(0, completedCountTotal - 1);
        }
        return {
          ...t,
          done,
          completedAt: done ? Date.now() : undefined,
        };
      });
      schedulePersist(toPersisted({ ...state, tasks, completedCountTotal }));
      return { tasks, completedCountTotal };
    });
    return becameDone;
  },

  deleteTask: (id) => {
    set((state) => {
      const index = state.tasks.findIndex((t) => t.id === id);
      if (index === -1) return state;
      const item = state.tasks[index];
      const tasks = state.tasks.filter((t) => t.id !== id);
      schedulePersist(toPersisted({ ...state, tasks }));
      return { tasks, lastDeleted: { item, index } };
    });
  },

  undoDelete: () => {
    set((state) => {
      if (!state.lastDeleted) return state;
      const { item, index } = state.lastDeleted;
      const clampedIndex = Math.max(0, Math.min(index, state.tasks.length));
      const tasks = [
        ...state.tasks.slice(0, clampedIndex),
        item,
        ...state.tasks.slice(clampedIndex),
      ];
      schedulePersist(toPersisted({ ...state, tasks }));
      return { tasks, lastDeleted: null };
    });
  },

  dismissUndo: () => {
    set({ lastDeleted: null });
  },

  updateTask: (id, patch) => {
    set((state) => {
      const tasks = state.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t));
      schedulePersist(toPersisted({ ...state, tasks }));
      return { tasks };
    });
  },

  addSubtask: (taskId, title) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    set((state) => {
      const tasks = state.tasks.map((t) => {
        if (t.id !== taskId) return t;
        const sub: Subtask = { id: makeId(), title: trimmed, done: false };
        return { ...t, subtasks: [...t.subtasks, sub] };
      });
      schedulePersist(toPersisted({ ...state, tasks }));
      return { tasks };
    });
  },

  toggleSubtask: (taskId, subtaskId) => {
    set((state) => {
      const tasks = state.tasks.map((t) => {
        if (t.id !== taskId) return t;
        return {
          ...t,
          subtasks: t.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s)),
        };
      });
      schedulePersist(toPersisted({ ...state, tasks }));
      return { tasks };
    });
  },

  deleteSubtask: (taskId, subtaskId) => {
    set((state) => {
      const tasks = state.tasks.map((t) => {
        if (t.id !== taskId) return t;
        return {
          ...t,
          subtasks: t.subtasks.filter((s) => s.id !== subtaskId),
        };
      });
      schedulePersist(toPersisted({ ...state, tasks }));
      return { tasks };
    });
  },

  clearCompleted: () => {
    set((state) => {
      const tasks = state.tasks.filter((t) => !t.done);
      schedulePersist(toPersisted({ ...state, tasks }));
      return { tasks };
    });
  },
}));
