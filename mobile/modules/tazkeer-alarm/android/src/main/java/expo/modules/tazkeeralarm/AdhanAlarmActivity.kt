package expo.modules.tazkeeralarm

import android.annotation.TargetApi
import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.util.TypedValue
import android.view.Gravity
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

/**
 * The full-screen adhan, shown over the lock screen at the prayer time:
 * the prayer's name and a Stop button. The sound belongs to the
 * notification, so it keeps playing if this screen is left.
 */
@TargetApi(26)
class AdhanAlarmActivity : Activity() {
  companion object {
    const val EXTRA_TITLE = "title"
    const val EXTRA_STOP = "stop"
    const val EXTRA_TINT = "tint"
  }

  private var notificationId = 0
  private val stopped = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = finish()
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
      setShowWhenLocked(true)
      setTurnScreenOn(true)
    } else {
      @Suppress("DEPRECATION")
      window.addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON)
    }
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

    notificationId = intent.getIntExtra(Alarms.EXTRA_NOTIFICATION, 0)
    val tint = try { Color.parseColor(intent.getStringExtra(EXTRA_TINT) ?: "") } catch (e: Exception) { Color.parseColor("#5B3A4A") }
    val dp = { v: Float -> TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, resources.displayMetrics).toInt() }

    val title = TextView(this).apply {
      text = intent.getStringExtra(EXTRA_TITLE) ?: ""
      setTextColor(Color.WHITE)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 34f)
      gravity = Gravity.CENTER
    }
    val stop = Button(this).apply {
      text = intent.getStringExtra(EXTRA_STOP) ?: "Stop"
      setTextColor(Color.WHITE)
      setTextSize(TypedValue.COMPLEX_UNIT_SP, 22f)
      isAllCaps = false
      background = GradientDrawable().apply {
        setColor(tint)
        cornerRadius = dp(40f).toFloat()
      }
      minWidth = dp(200f)
      minHeight = dp(64f)
      setOnClickListener {
        Alarms.stop(this@AdhanAlarmActivity, notificationId)
        finish()
      }
    }
    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setBackgroundColor(Color.parseColor("#1C1719"))
      setPadding(dp(24f), dp(24f), dp(24f), dp(24f))
      addView(title, LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT))
      addView(stop, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply {
        topMargin = dp(64f)
      })
    }
    setContentView(root)

    val filter = IntentFilter(Alarms.ACTION_STOPPED)
    if (Build.VERSION.SDK_INT >= 33) {
      registerReceiver(stopped, filter, Context.RECEIVER_NOT_EXPORTED)
    } else {
      @Suppress("UnspecifiedRegisterReceiverFlag")
      registerReceiver(stopped, filter)
    }
  }

  override fun onDestroy() {
    try { unregisterReceiver(stopped) } catch (e: Exception) {}
    super.onDestroy()
  }
}
