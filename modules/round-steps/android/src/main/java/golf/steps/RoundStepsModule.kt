package golf.steps

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.os.Handler
import android.os.Looper
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Keep the counter registered across Activity pauses while the user runs the
// location foreground service. The hardware value is cumulative since boot.
class RoundStepsModule : Module() {
  private var manager: SensorManager? = null
  private var listener: SensorEventListener? = null

  private fun stopCounting() {
    listener?.let { manager?.unregisterListener(it) }
    listener = null
  }

  override fun definition() = ModuleDefinition {
    Name("RoundSteps")
    Function("start") { id: String ->
      stopCounting()
      val context = requireNotNull(appContext.reactContext).applicationContext
      val sensors = context.getSystemService(Context.SENSOR_SERVICE) as SensorManager
      val sensor = sensors.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
      val prefs = context.getSharedPreferences("roundSteps", Context.MODE_PRIVATE)
      var previous: Int? = null
      val counter = object : SensorEventListener {
        override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) {}
        override fun onSensorChanged(event: SensorEvent) {
          if (listener !== this) return
          val current = event.values[0].toInt()
          val delta = current - (previous ?: current)
          previous = current
          if (delta > 0) prefs.edit().putInt(id, prefs.getInt(id, 0) + delta).apply()
        }
      }
      manager = sensors
      listener = counter
      sensor != null && sensors.registerListener(counter, sensor, SensorManager.SENSOR_DELAY_NORMAL, Handler(Looper.getMainLooper()))
    }
    Function("count") { id: String ->
      requireNotNull(appContext.reactContext).getSharedPreferences("roundSteps", Context.MODE_PRIVATE).getInt(id, 0)
    }
    Function("stop") { stopCounting() }
    Function("remove") { id: String ->
      requireNotNull(appContext.reactContext).getSharedPreferences("roundSteps", Context.MODE_PRIVATE).edit().remove(id).apply()
    }
    OnDestroy { stopCounting() }
  }
}
