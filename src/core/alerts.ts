import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/** Um aviso semanal: dia (0 = segunda), hora de início e texto. */
export type Alert = { key: string; day: number; minutes: number; title: string; body: string };

const CHANNEL = 'missoes';
let initialized = false;

/** Notificações locais de início das missões. Tudo agendado no próprio celular. */
async function init() {
  if (initialized) return;
  initialized = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Missões começando',
      description: 'Avisa quando o horário de uma missão começa.',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#82AAFF',
    });
  }
}

export async function requestAlertPermission(): Promise<boolean> {
  try {
    await init();
    const cur = await Notifications.getPermissionsAsync();
    if (cur.granted) return true;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

/** Troca todas as notificações agendadas pelas de [alerts]. */
export async function replaceAllAlerts(alerts: Alert[]) {
  try {
    await init();
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!alerts.length) return;
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;
    // O iOS guarda no máximo 64 avisos agendados.
    const max = Platform.OS === 'ios' ? 60 : 400;
    for (const a of alerts.slice(0, max)) {
      await Notifications.scheduleNotificationAsync({
        content: { title: a.title, body: a.body, data: { key: a.key } },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          channelId: CHANNEL,
          // 1 = domingo ... 7 = sábado
          weekday: ((a.day + 1) % 7) + 1,
          hour: Math.floor(a.minutes / 60),
          minute: a.minutes % 60,
        },
      });
    }
  } catch (e) {
    console.warn('Falha ao agendar notificações:', e);
  }
}
