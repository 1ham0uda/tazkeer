// Full-screen adhan alarms with Apple AlarmKit (iOS 26 and later). The system
// shows them like the Clock app's alarms (also with the phone on silent) and
// plays the adhan until the person stops it. Scheduled only on this phone.
import ExpoModulesCore
import SwiftUI
#if canImport(AlarmKit)
import ActivityKit
import AlarmKit
#endif

struct AdhanAlarm: Record {
  @Field var epochSeconds: Double = 0
  @Field var title: String = ""
  @Field var stopLabel: String = ""
  /** A sound file in the app bundle (caf/wav). */
  @Field var sound: String = ""
  /// Android only (its notification channel); unused here.
  @Field var channel: String = ""
}

#if canImport(AlarmKit)
@available(iOS 26.0, *)
struct AdhanMeta: AlarmMetadata {}
#endif

public class TazkeerAlarmModule: Module {
  public func definition() -> ModuleDefinition {
    Name("TazkeerAlarm")

    Function("isAvailable") { () -> Bool in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) { return true }
      #endif
      return false
    }

    AsyncFunction("authorization") { () -> String in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) { return Self.state(AlarmManager.shared.authorizationState) }
      #endif
      return "unavailable"
    }

    AsyncFunction("requestAuthorization") { () async -> String in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        do {
          return Self.state(try await AlarmManager.shared.requestAuthorization())
        } catch {
          return Self.state(AlarmManager.shared.authorizationState)
        }
      }
      #endif
      return "unavailable"
    }

    /// Replaces every alarm of the app with these. Returns how many were scheduled.
    AsyncFunction("replaceAll") { (alarms: [AdhanAlarm], tint: String) async throws -> Int in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        let manager = AlarmManager.shared
        for a in (try? manager.alarms) ?? [] { try? manager.cancel(id: a.id) }
        var n = 0
        for a in alarms {
          let alert = AlarmPresentation.Alert(
            title: LocalizedStringResource(stringLiteral: a.title),
            stopButton: AlarmButton(text: LocalizedStringResource(stringLiteral: a.stopLabel), textColor: .white, systemImageName: "stop.circle")
          )
          let attributes = AlarmAttributes<AdhanMeta>(presentation: AlarmPresentation(alert: alert), metadata: AdhanMeta(), tintColor: Self.color(tint))
          let sound: AlertConfiguration.AlertSound = a.sound.isEmpty ? .default : .named(a.sound)
          let config = AlarmManager.AlarmConfiguration<AdhanMeta>(
            countdownDuration: nil,
            schedule: .fixed(Date(timeIntervalSince1970: a.epochSeconds)),
            attributes: attributes,
            stopIntent: nil,
            secondaryIntent: nil,
            sound: sound
          )
          do {
            _ = try await manager.schedule(id: UUID(), configuration: config)
            n += 1
          } catch {
            // Skipped (for example, a time already past); the rest still go in.
          }
        }
        return n
      }
      #endif
      return 0
    }

    AsyncFunction("cancelAll") { () -> Void in
      #if canImport(AlarmKit)
      if #available(iOS 26.0, *) {
        for a in (try? AlarmManager.shared.alarms) ?? [] { try? AlarmManager.shared.cancel(id: a.id) }
      }
      #endif
    }
  }

  #if canImport(AlarmKit)
  @available(iOS 26.0, *)
  static func state(_ s: AlarmManager.AuthorizationState) -> String {
    switch s {
    case .authorized: return "authorized"
    case .denied: return "denied"
    case .notDetermined: return "notDetermined"
    @unknown default: return "denied"
    }
  }
  #endif

  static func color(_ hex: String) -> Color {
    var v: UInt64 = 0
    Scanner(string: hex.replacingOccurrences(of: "#", with: "")).scanHexInt64(&v)
    return Color(red: Double((v >> 16) & 0xFF) / 255, green: Double((v >> 8) & 0xFF) / 255, blue: Double(v & 0xFF) / 255)
  }
}
