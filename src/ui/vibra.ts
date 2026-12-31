import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Uma coisa boa aconteceu: meta batida com o relógio andando. */
export function vibraBom() {
  if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

/** Encaixe leve. Nunca é o único aviso: muita gente deixa a vibração desligada. */
export function vibraLeve() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}
