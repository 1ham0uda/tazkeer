Pod::Spec.new do |s|
  s.name           = 'TazkeerAlarm'
  s.version        = '0.1.0'
  s.summary        = 'Prayer-time adhan alarms with Apple AlarmKit (iOS 26 and later).'
  s.description    = 'Local module of the Tazkeer app: schedules full-screen alarms that play the adhan.'
  s.author         = 'Tazkeer'
  s.homepage       = 'https://tazkeer.app'
  s.license        = { :type => 'Proprietary' }
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  # Weak, so the app still opens on iOS versions without AlarmKit.
  s.weak_frameworks = 'AlarmKit'
  s.source_files   = '**/*.swift'
end
