package expo.modules.tazkeeralarm

import android.annotation.TargetApi
import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject

/** One adhan alarm, as the app sends it and as it is kept for a restart. */
data class Alarm(
  val atMillis: Long,
  val title: String,
  val stopLabel: String,
  val sound: String,
  val channel: String,
  val tint: String,
) {
  fun toJson(): JSONObject = JSONObject()
    .put("at", atMillis).put("title", title).put("stop", stopLabel)
    .put("sound", sound).put("channel", channel).put("tint", tint)

  companion object {
    fun fromJson(o: JSONObject) = Alarm(
      o.getLong("at"), o.getString("title"), o.getString("stop"),
      o.getString("sound"), o.optString("channel"), o.optString("tint"),
    )
  }
}

/**
 * Schedules the adhan alarms with AlarmManager.setAlarmClock (exact, shown
 * by the system as the next alarm) and keeps them, so they can be set again
 * after a restart. Nothing leaves the phone.
 */
@TargetApi(26)
object Alarms {
  const val MAX = 64
  private const val PREFS = "tazkeer_alarm"
  private const val KEY = "alarms"
  const val EXTRA_INDEX = "index"
  const val EXTRA_NOTIFICATION = "notification"
  const val ACTION_STOPPED = "expo.modules.tazkeeralarm.STOPPED"

  fun canSchedule(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true
    return context.getSystemService(AlarmManager::class.java).canScheduleExactAlarms()
  }

  fun notificationsOn(context: Context): Boolean =
    context.getSystemService(NotificationManager::class.java).areNotificationsEnabled()

  fun fullScreenAllowed(context: Context): Boolean {
    if (Build.VERSION.SDK_INT < 34) return true
    return context.getSystemService(NotificationManager::class.java).canUseFullScreenIntent()
  }

  fun saved(context: Context): List<Alarm> {
    val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, null) ?: return emptyList()
    return try {
      val arr = JSONArray(raw)
      (0 until arr.length()).map { Alarm.fromJson(arr.getJSONObject(it)) }
    } catch (e: Exception) {
      emptyList()
    }
  }

  private fun save(context: Context, alarms: List<Alarm>) {
    val arr = JSONArray()
    alarms.forEach { arr.put(it.toJson()) }
    context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, arr.toString()).apply()
  }

  private fun operation(context: Context, index: Int, flags: Int): PendingIntent? =
    PendingIntent.getBroadcast(
      context, index,
      Intent(context, AlarmReceiver::class.java).putExtra(EXTRA_INDEX, index),
      flags or PendingIntent.FLAG_IMMUTABLE,
    )

  fun cancelAll(context: Context) {
    val manager = context.getSystemService(AlarmManager::class.java)
    for (i in 0 until MAX) {
      operation(context, i, PendingIntent.FLAG_NO_CREATE)?.let {
        manager.cancel(it)
        it.cancel()
      }
    }
    save(context, emptyList())
  }

  /** Replaces every waiting alarm with these. Returns how many were set. */
  fun replaceAll(context: Context, alarms: List<Alarm>): Int {
    cancelAll(context)
    val now = System.currentTimeMillis()
    val future = alarms.filter { it.atMillis > now }.sortedBy { it.atMillis }.take(MAX)
    save(context, future)
    if (!canSchedule(context)) return 0
    val manager = context.getSystemService(AlarmManager::class.java)
    val show = context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
      PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_IMMUTABLE)
    }
    future.forEachIndexed { i, a ->
      val op = operation(context, i, PendingIntent.FLAG_UPDATE_CURRENT) ?: return@forEachIndexed
      manager.setAlarmClock(AlarmManager.AlarmClockInfo(a.atMillis, show), op)
    }
    return future.size
  }

  /** After a restart or when the permission comes back: set the kept alarms again. */
  fun restore(context: Context) {
    val kept = saved(context)
    if (kept.isNotEmpty()) replaceAll(context, kept)
  }

  private fun soundUri(context: Context, sound: String): Uri {
    val name = sound.substringBefore('.')
    val id = context.resources.getIdentifier(name, "raw", context.packageName)
    return if (id != 0) Uri.parse("android.resource://${context.packageName}/raw/$name")
    else RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
  }

  /**
   * One channel per adhan recording, because a channel's sound is fixed. It
   * plays through the alarm stream, so it is heard on silent like an alarm.
   */
  private fun channelFor(context: Context, a: Alarm): String {
    val name = a.sound.substringBefore('.')
    val id = "tazkeer-adhan-alarm-$name"
    val manager = context.getSystemService(NotificationManager::class.java)
    if (manager.getNotificationChannel(id) == null) {
      val ch = NotificationChannel(id, a.channel.ifEmpty { "Adhan" }, NotificationManager.IMPORTANCE_HIGH)
      ch.setSound(
        soundUri(context, a.sound),
        AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build(),
      )
      ch.setBypassDnd(true)
      ch.lockscreenVisibility = Notification.VISIBILITY_PUBLIC
      manager.createNotificationChannel(ch)
    }
    return id
  }

  fun tintColor(a: Alarm): Int = try {
    Color.parseColor(a.tint)
  } catch (e: Exception) {
    Color.parseColor("#5B3A4A")
  }

  /** Shows the ringing adhan: full screen where allowed, otherwise a notification. */
  fun ring(context: Context, index: Int) {
    val a = saved(context).getOrNull(index) ?: return
    val id = 7100 + index
    val screen = Intent(context, AdhanAlarmActivity::class.java)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_USER_ACTION)
      .putExtra(AdhanAlarmActivity.EXTRA_TITLE, a.title)
      .putExtra(AdhanAlarmActivity.EXTRA_STOP, a.stopLabel)
      .putExtra(AdhanAlarmActivity.EXTRA_TINT, a.tint)
      .putExtra(EXTRA_NOTIFICATION, id)
    val screenIntent = PendingIntent.getActivity(context, id, screen, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    val stop = PendingIntent.getBroadcast(
      context, id,
      Intent(context, StopReceiver::class.java).putExtra(EXTRA_NOTIFICATION, id),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    val n = Notification.Builder(context, channelFor(context, a))
      .setSmallIcon(context.applicationInfo.icon)
      .setContentTitle(a.title)
      .setCategory(Notification.CATEGORY_ALARM)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .setColor(tintColor(a))
      .setOngoing(true)
      .setAutoCancel(false)
      .setContentIntent(screenIntent)
      .setFullScreenIntent(screenIntent, true)
      .addAction(Notification.Action.Builder(null, a.stopLabel, stop).build())
      .setTimeoutAfter(15 * 60 * 1000L)
      .build()
    context.getSystemService(NotificationManager::class.java).notify(id, n)
  }

  /** Stops the adhan: removing its notification stops its sound. */
  fun stop(context: Context, notificationId: Int) {
    context.getSystemService(NotificationManager::class.java).cancel(notificationId)
    context.sendBroadcast(Intent(ACTION_STOPPED).setPackage(context.packageName))
  }
}
