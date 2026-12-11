import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { TodoItem } from '../types/todo';

export const REMINDER_CHANNEL_ID = 'tdl-reminders';
const WATER_NOTIF_ID_KEY = 'tdl.waterNotificationId';
const STUDY_NOTIF_ID_KEY = 'tdl.studyNotificationId';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function initNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (window.Notification.permission === 'granted') return true;
      if (window.Notification.permission !== 'denied') {
        const res = await window.Notification.requestPermission();
        return res === 'granted';
      }
    }
    return false;
  }

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
        name: 'Task Reminders',
        // AndroidImportance.MAX (5) enables heads-up pop-up notifications
        importance: 5 as Notifications.AndroidImportance,
        vibrationPattern: [0, 200, 150, 200],
        sound: 'default',
      });
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;

    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export function parseDueDateTime(dueDate?: string, dueTime?: string): Date | null {
  if (!dueDate || !dueTime) return null;
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dueDate.trim());
  const timeMatch = /^(\d{1,2}):(\d{2})$/.exec(dueTime.trim());
  if (!dateMatch || !timeMatch) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]) - 1;
  const day = Number(dateMatch[3]);
  const hours = Number(timeMatch[1]);
  const mins = Number(timeMatch[2]);

  if (hours < 0 || hours > 23 || mins < 0 || mins > 59) return null;

  const target = new Date(year, month, day, hours, mins, 0, 0);
  if (Number.isNaN(target.getTime()) || target.getTime() <= Date.now()) {
    return null;
  }
  return target;
}

export async function cancelTaskNotification(notificationId?: string): Promise<void> {
  if (!notificationId || Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // Ignore if already fired or cancelled
  }
}

export async function scheduleTaskNotification(task: TodoItem): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  await cancelTaskNotification(task.notificationId);
  if (task.done) return null;

  const triggerDate = parseDueDateTime(task.dueDate, task.dueTime);
  if (!triggerDate) return null;

  try {
    const granted = await initNotifications();
    if (!granted) return null;

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Reminder: ${task.title}`,
        body: task.notes || `Priority: ${task.priority.toUpperCase()} · #${task.tag}`,
        data: { taskId: task.id },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
        ...(Platform.OS === 'android' ? { channelId: REMINDER_CHANNEL_ID } : {}),
      },
    });
    return id;
  } catch {
    return null;
  }
}

export async function sendTestPopupNotification(
  title = 'TDL Reminder',
  body = 'Pop-up notifications are active on your device.'
): Promise<boolean> {
  if (Platform.OS === 'web') {
    const granted = await initNotifications();
    if (granted && typeof window !== 'undefined' && 'Notification' in window) {
      new window.Notification(title, { body });
      return true;
    }
    return false;
  }

  try {
    const granted = await initNotifications();
    if (!granted) return false;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 1,
        ...(Platform.OS === 'android' ? { channelId: REMINDER_CHANNEL_ID } : {}),
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function cancelHourlyWaterReminder(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const existingId = await AsyncStorage.getItem(WATER_NOTIF_ID_KEY);
    if (existingId) {
      await Notifications.cancelScheduledNotificationAsync(existingId);
      await AsyncStorage.removeItem(WATER_NOTIF_ID_KEY);
    }
  } catch {
    // Ignore cleanup errors
  }
}

export async function scheduleHourlyWaterReminder(): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  await cancelHourlyWaterReminder();

  try {
    const granted = await initNotifications();
    if (!granted) return null;

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Drink Water',
        body: 'Hourly reminder: take a moment to drink a glass of water.',
        data: { kind: 'water-hourly' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 3600,
        repeats: true,
        ...(Platform.OS === 'android' ? { channelId: REMINDER_CHANNEL_ID } : {}),
      },
    });

    await AsyncStorage.setItem(WATER_NOTIF_ID_KEY, id);
    return id;
  } catch {
    return null;
  }
}

export async function cancelStudyEndNotification(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const existingId = await AsyncStorage.getItem(STUDY_NOTIF_ID_KEY);
    if (existingId) {
      await Notifications.cancelScheduledNotificationAsync(existingId);
      await AsyncStorage.removeItem(STUDY_NOTIF_ID_KEY);
    }
  } catch {
    // Ignore cleanup errors
  }
}

export async function scheduleStudyEndNotification(
  endTimestampMs: number,
  durationMinutes: number
): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  await cancelStudyEndNotification();
  if (endTimestampMs <= Date.now()) return null;

  try {
    const granted = await initNotifications();
    if (!granted) return null;

    const hrs = (durationMinutes / 60).toFixed(1).replace(/\.0$/, '');
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Study Session Complete',
        body: `Great focus! Your ${hrs}h study lock has finished.`,
        data: { kind: 'study-complete' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(endTimestampMs),
        ...(Platform.OS === 'android' ? { channelId: REMINDER_CHANNEL_ID } : {}),
      },
    });

    await AsyncStorage.setItem(STUDY_NOTIF_ID_KEY, id);
    return id;
  } catch {
    return null;
  }
}
