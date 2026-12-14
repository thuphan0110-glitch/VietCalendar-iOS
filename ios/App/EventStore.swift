import Foundation

// All disk access is serialized and performed off the UI actor. Only the app
// selects storage and export paths. Never treat a read failure as an empty store.
actor EventStore {
    static let limit = 25 * 1024 * 1024
    private var ready = false
    private let filename: String

    #if STORE_TEST
    private let testFolder: URL
    init(folder: URL) {
        testFolder = folder
        filename = "events.json"
    }
    #else
    init() {
        #if DEBUG && targetEnvironment(simulator)
        filename = ProcessInfo.processInfo.arguments.contains("--calendar-smoke")
            ? "smoke-events.json" : "events.json"
        #else
        filename = "events.json"
        #endif
    }

    #endif

    private func location() throws -> URL {
        #if STORE_TEST
        return testFolder.appendingPathComponent(filename)
        #else
        try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask,
                                    appropriateFor: nil, create: true)
            .appendingPathComponent(filename)
        #endif
    }

    private static func read(_ file: URL) throws -> String {
        let stream = try FileHandle(forReadingFrom: file)
        defer { try? stream.close() }
        var bytes = Data()
        while let chunk = try stream.read(upToCount: 65536), !chunk.isEmpty {
            guard bytes.count + chunk.count <= Self.limit else { throw CocoaError(.fileReadTooLarge) }
            bytes.append(chunk)
        }
        guard !bytes.isEmpty, let text = String(data: bytes, encoding: .utf8)
        else { throw CocoaError(.fileReadCorruptFile) }
        return text
    }

    #if os(iOS)
    // Open in place so a large document isn't copied into the app's sandbox.
    // The security-scoped grant lasts for this single coordinated read.
    func importFile(_ url: URL) throws -> String {
        guard url.isFileURL else { throw CocoaError(.fileReadNoPermission) }
        let scoped = url.startAccessingSecurityScopedResource()
        defer { if scoped { url.stopAccessingSecurityScopedResource() } }
        var failure: NSError?
        var result: Result<String, Error>?
        let coordinator = NSFileCoordinator(filePresenter: nil)
        coordinator.coordinate(readingItemAt: url, options: [], error: &failure) { file in
            result = Result {
                let values = try file.resourceValues(forKeys: [.isRegularFileKey, .isSymbolicLinkKey])
                guard values.isRegularFile == true, values.isSymbolicLink != true
                else { throw CocoaError(.fileReadCorruptFile) }
                return try Self.read(file)
            }
        }
        if let failure { throw failure }
        guard let result else { throw CocoaError(.fileReadUnknown) }
        return try result.get()
    }

    #endif

    func load() throws -> String {
        ready = false
        let file = try location()
        let value: String
        do {
            value = try Self.read(file)
        } catch let error as CocoaError where error.code == .fileReadNoSuchFile || error.code == .fileNoSuchFile {
            value = ""
        }
        ready = true
        return value
    }

    private func write(_ text: String, to file: URL) throws {
        let bytes = Data(text.utf8)
        guard !bytes.isEmpty, bytes.count <= Self.limit,
              let object = try JSONSerialization.jsonObject(with: bytes) as? [String: Any],
              object["schema"] as? Int == 1, let events = object["events"] as? [Any],
              events.count <= 10000
        else { throw CocoaError(.fileReadCorruptFile) }
        try bytes.write(to: file, options: [.atomic, .completeFileProtection])
    }

    func save(_ text: String) throws {
        guard ready else { throw CocoaError(.fileWriteNoPermission) }
        try write(text, to: location())
    }

    func prepareExport(_ text: String) throws -> URL {
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        let file = folder.appendingPathComponent("VIET_CALENDAR_2.0.0.json")
        do {
            try write(text, to: file)
            return file
        } catch {
            try? FileManager.default.removeItem(at: folder)
            throw error
        }
    }
}
