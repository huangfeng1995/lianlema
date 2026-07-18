import Flutter
import UIKit
import UserNotifications
import WidgetKit

@main
@objc class AppDelegate: FlutterAppDelegate, FlutterImplicitEngineDelegate {
  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    // iOS 10+ 通知权限请求
    if #available(iOS 10.0, *) {
      UNUserNotificationCenter.current().delegate = self
    }

    // 注册 Widget Method Channel
    if let controller = window?.rootViewController as? FlutterViewController {
      let channel = FlutterMethodChannel(
        name: "com.lianlema/widget",
        binaryMessenger: controller.binaryMessenger
      )
      channel.setMethodCallHandler { [weak self] call, result in
        self?.handleWidgetMethodCall(call, result: result)
      }
    }

    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  func didInitializeImplicitFlutterEngine(_ engineBridge: FlutterImplicitEngineBridge) {
    GeneratedPluginRegistrant.register(with: engineBridge.pluginRegistry)
  }

  private func handleWidgetMethodCall(_ call: FlutterMethodCall, result: @escaping FlutterResult) {
    switch call.method {
    case "updateWidget":
      guard let args = call.arguments as? [String: Any],
            let data = args["data"] as? String else {
        result(FlutterError(code: "INVALID_ARGUMENT", message: "Missing data", details: nil))
        return
      }
      updateWidgetData(jsonString: data)
      result(nil)
    default:
      result(FlutterMethodNotImplemented)
    }
  }

  private func updateWidgetData(jsonString: String) {
    guard let containerURL = FileManager.default.containerURL(
      forSecurityApplicationGroupIdentifier: "group.com.lianlema.app"
    ) else {
      print("[Widget] App Group not available")
      return
    }

    let fileURL = containerURL.appendingPathComponent("widget_data.json")
    do {
      try jsonString.write(to: fileURL, atomically: true, encoding: .utf8)
      print("[Widget] Data saved successfully")

      // 刷新所有 Widget
      if #available(iOS 14.0, *) {
        WidgetCenter.shared.reloadAllTimelines()
      }
    } catch {
      print("[Widget] Failed to save data: \(error)")
    }
  }
}
