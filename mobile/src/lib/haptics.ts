// Light haptic feedback for counting (tasbih and adhkar). The phone's own
// settings decide whether it is felt; failures are ignored (no haptic engine).
import * as Haptics from "expo-haptics";

/** One count. */
export const tick = () => void Haptics.selectionAsync().catch(() => undefined);
/** A round or a dhikr's repetitions completed. */
export const complete = () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
