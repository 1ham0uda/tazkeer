package expo.modules.tazkeeralarm

import android.annotation.TargetApi
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Fires at the prayer time. */
@TargetApi(26)
class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    Alarms.ring(context, intent.getIntExtra(Alarms.EXTRA_INDEX, -1))
  }
}

/** The Stop button on the notification. */
@TargetApi(26)
class StopReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    Alarms.stop(context, intent.getIntExtra(Alarms.EXTRA_NOTIFICATION, 0))
  }
}

/** After a restart, an app update, or when exact alarms are allowed again. */
@TargetApi(26)
class RestoreReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      Intent.ACTION_BOOT_COMPLETED,
      Intent.ACTION_MY_PACKAGE_REPLACED,
      "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" -> Alarms.restore(context)
    }
  }
}
