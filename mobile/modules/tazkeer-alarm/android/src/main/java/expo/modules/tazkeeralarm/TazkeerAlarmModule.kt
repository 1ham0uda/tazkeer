package expo.modules.tazkeeralarm

import android.annotation.TargetApi
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

class AdhanAlarm : Record {
  @Field var epochSeconds: Double = 0.0
  @Field var title: String = ""
  @Field var stopLabel: String = ""
  @Field var sound: String = ""
  @Field var channel: String = ""
}

/**
 * Full-screen adhan alarms on Android, the counterpart of the iOS AlarmKit
 * module (ADR 0021). Same JavaScript API; Android adds settings shortcuts,
 * because its permissions are granted in Settings, not in a prompt.
 */
@TargetApi(26)
class TazkeerAlarmModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext) { "No Android context" }

  private fun state(): String =
    if (Alarms.canSchedule(context) && Alarms.notificationsOn(context)) "authorized" else "denied"

  override fun definition() = ModuleDefinition {
    Name("TazkeerAlarm")

    Function("isAvailable") { Build.VERSION.SDK_INT >= Build.VERSION_CODES.O }

    AsyncFunction("authorization") { state() }

    // Exact alarms cannot be asked for in a prompt: this opens the system
    // page ("Alarms & reminders") and answers with the state as it is now.
    // The app checks again when it comes back to the front.
    AsyncFunction("requestAuthorization") {
      if (!Alarms.canSchedule(context)) openSettings("exact")
      state()
    }

    AsyncFunction("replaceAll") { alarms: List<AdhanAlarm>, tint: String ->
      Alarms.replaceAll(context, alarms.map {
        Alarm((it.epochSeconds * 1000).toLong(), it.title, it.stopLabel, it.sound, it.channel, tint)
      })
    }

    AsyncFunction("cancelAll") { Alarms.cancelAll(context) }

    Function("fullScreenAllowed") { Alarms.fullScreenAllowed(context) }

    Function("openSettings") { kind: String -> openSettings(kind) }
  }

  private fun openSettings(kind: String) {
    val pkg = Uri.parse("package:${context.packageName}")
    val intent = when {
      kind == "exact" && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ->
        Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, pkg)
      kind == "fullScreen" && Build.VERSION.SDK_INT >= 34 ->
        Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, pkg)
      kind == "notifications" ->
        Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
      else -> Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, pkg)
    }
    context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  }
}
