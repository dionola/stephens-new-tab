// Prints today's + upcoming calendar events as JSON using EventKit.
// Usage: tabliss-events [days]
import EventKit
import Foundation

let days = Int(CommandLine.arguments.dropFirst().first ?? "2") ?? 2
let store = EKEventStore()
let sema = DispatchSemaphore(value: 0)
var granted = false
if #available(macOS 14.0, *) {
  store.requestFullAccessToEvents { ok, _ in granted = ok; sema.signal() }
} else {
  store.requestAccess(to: .event) { ok, _ in granted = ok; sema.signal() }
}
sema.wait()
guard granted else {
  FileHandle.standardError.write("Not authorized to access calendars (-1743)\n".data(using: .utf8)!)
  exit(2)
}
let cal = Calendar.current
let start = cal.startOfDay(for: Date())
let end = cal.date(byAdding: .day, value: days, to: start)!
let pred = store.predicateForEvents(withStart: start, end: end, calendars: nil)
let iso = ISO8601DateFormatter()
func hex(_ c: CGColor?) -> String? {
  guard let c = c, let comps = c.components, comps.count >= 3 else { return nil }
  return String(format: "#%02X%02X%02X", Int(comps[0] * 255), Int(comps[1] * 255), Int(comps[2] * 255))
}
let out: [[String: Any]] = store.events(matching: pred).map { e in
  var d: [String: Any] = [
    "id": e.eventIdentifier ?? UUID().uuidString,
    "title": e.title ?? "",
    "calendar": e.calendar.title,
    "start": iso.string(from: e.startDate),
    "end": iso.string(from: e.endDate),
    "allDay": e.isAllDay,
  ]
  if let l = e.location, !l.isEmpty { d["location"] = l }
  if let c = hex(e.calendar.cgColor) { d["colour"] = c }
  if let u = e.url { d["url"] = u.absoluteString }
  return d
}
let data = try JSONSerialization.data(withJSONObject: out)
FileHandle.standardOutput.write(data)
