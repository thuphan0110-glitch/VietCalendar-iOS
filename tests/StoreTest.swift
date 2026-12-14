import Foundation

@main struct StoreTest {
    static func main() async throws {
        let fm = FileManager.default
        let dir = fm.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try fm.createDirectory(at: dir, withIntermediateDirectories: true)
        defer { try? fm.removeItem(at: dir) }
        let store = EventStore(folder: dir)
        let data = #"{"schema":1,"events":[{"title":"Giỗ tổ 🌸"}]}"#
        do { try await store.save(data); fatalError("write before load") } catch {}
        let initial = try await store.load()
        precondition(initial.isEmpty)
        try await store.save(data)
        let second = EventStore(folder: dir)
        let saved = try await second.load()
        precondition(saved == data)
        for bad in ["", "oops", #"{"schema":2,"events":[]}"#,
                    #"{"schema":1,"events":"oops"}"#,
                    "{\"schema\":1,\"events\":[" + String(repeating: "{},", count: 10000) + "{}]}"] {
            do { try await second.save(bad); fatalError("invalid input") } catch {}
        }
        let after = try await second.load()
        precondition(after == data)
        let copy = try await second.prepareExport(after)
        defer { try? fm.removeItem(at: copy.deletingLastPathComponent()) }
        let bytes = try Data(contentsOf: copy)
        precondition(bytes == Data(data.utf8))
        let file = dir.appendingPathComponent("events.json")
        for broken in [Data(), Data([0xff]), Data(repeating: 97, count: EventStore.limit + 1)] {
            try broken.write(to: file)
            do { _ = try await second.load(); fatalError("bad store") } catch {}
            do { try await second.save(data); fatalError("overwrote bad store") } catch {}
        }
        print("PASS Swift EventStore load, save, reload, export, size, invalid UTF-8, write lock")
    }
}
