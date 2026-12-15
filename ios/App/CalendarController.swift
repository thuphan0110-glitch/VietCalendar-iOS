import UIKit
import WebKit
import UniformTypeIdentifiers

// WKUserContentController retains its handler. This proxy avoids retaining the
// entire window and website when a scene is discarded.
private final class MessageProxy: NSObject, WKScriptMessageHandler {
    weak var owner: CalendarController?

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        owner?.receive(message)
    }
}

final class CalendarController: UIViewController, WKNavigationDelegate, WKUIDelegate, UIDocumentPickerDelegate {
    private struct Request {
        let id: Int
        let generation: Int
    }
    private let store = EventStore()
    private let page = Bundle.main.url(forResource: "index", withExtension: "html")
    private var web: WKWebView!
    private var generation = 0
    private var importing: Request?

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground
        let config = WKWebViewConfiguration()
        let proxy = MessageProxy()
        proxy.owner = self
        config.userContentController.add(proxy, name: "viet")
        let initialSize = textSize
        config.userContentController.addUserScript(WKUserScript(
            source: """
            (() => {
              const apply = () => document.documentElement.style.fontSize='\(initialSize)px';
              if (document.documentElement) apply();
              else document.addEventListener('DOMContentLoaded', apply, {once:true});
            })();
            """,
            injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsLinkPreview = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        let safe = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            web.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
            web.topAnchor.constraint(equalTo: safe.topAnchor),
            web.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor)
        ])
        registerForTraitChanges([UITraitPreferredContentSizeCategory.self]) {
            (controller: CalendarController, _: UITraitCollection) in controller.updateTextSize()
        }
        openPage()
    }

    private var textSize: Int {
        let scaled = UIFontMetrics(forTextStyle: .body).scaledValue(for: 16, compatibleWith: traitCollection)
        return Int(min(26, max(15, scaled.rounded())))
    }

    private func updateTextSize() {
        guard trusted(web.url) else { return }
        web.callAsyncJavaScript("document.documentElement.style.fontSize = size + 'px'",
                                arguments: ["size": textSize], in: nil, in: .page, completionHandler: nil)
    }

    private func openPage() {
        guard let page else {
            let label = UILabel(frame: view.bounds)
            label.text = "Thiếu tệp lịch. Vui lòng cài lại bản đầy đủ."
            label.numberOfLines = 0
            label.textAlignment = .center
            label.autoresizingMask = [.flexibleWidth, .flexibleHeight]
            view.addSubview(label)
            return
        }
        generation += 1
        web.loadFileURL(page, allowingReadAccessTo: page)
    }

    func resume() {
        guard isViewLoaded, trusted(web.url) else { return }
        updateTextSize()
        web.evaluateJavaScript("window.vietResume?.()", completionHandler: nil)
    }

    private func trusted(_ url: URL?) -> Bool {
        guard let url, let page, url.isFileURL,
              (url.host ?? "") == (page.host ?? ""), url.query == nil, url.fragment == nil else { return false }
        return url.standardizedFileURL.path == page.standardizedFileURL.path
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let local = action.targetFrame?.isMainFrame == true && trusted(action.request.url)
        decisionHandler(local ? .allow : .cancel)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        openPage()
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        guard frame.isMainFrame, trusted(frame.request.url), presentedViewController == nil,
              view.window != nil else { completionHandler(false); return }
        let dialog = UIAlertController(title: "VIỆT CALENDAR", message: message, preferredStyle: .alert)
        dialog.addAction(UIAlertAction(title: "Hủy", style: .cancel) { _ in completionHandler(false) })
        dialog.addAction(UIAlertAction(title: "Đồng ý", style: .default) { _ in completionHandler(true) })
        present(dialog, animated: true)
    }

    fileprivate func receive(_ message: WKScriptMessage) {
        guard message.name == "viet", message.webView === web, message.frameInfo.isMainFrame,
              trusted(message.frameInfo.request.url),
              let body = message.body as? [String: Any],
              let id = body["id"] as? Int, let op = body["op"] as? String
        else { return }
        let request = Request(id: id, generation: generation)
        let data = body["data"] as? String ?? ""
        guard data.utf8.count <= EventStore.limit else {
            reply(request, false, "Tệp vượt quá 25 MiB.")
            return
        }
        switch op {
        case "load", "save", "export":
            Task {
                do {
                    switch op {
                    case "load":
                        let text = try await store.load()
                        reply(request, true, text)
                    case "save":
                        try await store.save(data)
                        reply(request, true)
                    default:
                        let file = try await store.prepareExport(data)
                        share(file, request: request)
                    }
                } catch {
                    reply(request, false, "Không thể đọc hoặc ghi dữ liệu. Hãy kiểm tra bộ nhớ và mở khóa thiết bị.")
                }
            }
        case "import":
            guard presentedViewController == nil, importing == nil, view.window != nil else {
                reply(request, false, "cancel")
                return
            }
            importing = request
            let picker = UIDocumentPickerViewController(forOpeningContentTypes: [.json], asCopy: false)
            picker.allowsMultipleSelection = false
            picker.delegate = self
            picker.modalPresentationStyle = .fullScreen
            present(picker, animated: true)
        case "haptic":
            UISelectionFeedbackGenerator().selectionChanged()
            reply(request, true)
        default:
            reply(request, false, "Thao tác không được hỗ trợ.")
        }
    }

    private func reply(_ request: Request, _ ok: Bool, _ value: String = "") {
        guard generation == request.generation else { return }
        // Constant source and structured arguments. No data is parsed as JavaScript.
        web.callAsyncJavaScript("window.vietReply(id, ok, value)",
                                arguments: ["id": request.id, "ok": ok, "value": value],
                                in: nil, in: .page, completionHandler: nil)
    }

    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
        if let request = importing { reply(request, false, "cancel") }
        importing = nil
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        guard let request = importing else { return }
        importing = nil
        guard let file = urls.first else { reply(request, false, "cancel"); return }
        Task {
            do {
                let text = try await store.importFile(file)
                reply(request, true, text)
            } catch {
                reply(request, false, "Không đọc được tệp JSON UTF-8. Giới hạn 25 MiB.")
            }
        }
    }

    private func share(_ file: URL, request: Request) {
        guard generation == request.generation, presentedViewController == nil, view.window != nil else {
            try? FileManager.default.removeItem(at: file.deletingLastPathComponent())
            reply(request, false, "cancel")
            return
        }
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = web
        sheet.popoverPresentationController?.sourceRect = CGRect(x: web.bounds.midX,
                                                                  y: web.bounds.midY, width: 1, height: 1)
        sheet.completionWithItemsHandler = { [weak self] _, completed, _, error in
            try? FileManager.default.removeItem(at: file.deletingLastPathComponent())
            self?.reply(request, completed && error == nil, error != nil ? "Chia sẻ thất bại." : (completed ? "" : "cancel"))
        }
        present(sheet, animated: true)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        updateTextSize()
        #if DEBUG && targetEnvironment(simulator)
        // This probe has its own filename and is completely absent from device builds.
        guard ProcessInfo.processInfo.arguments.contains("--calendar-smoke"),
              Bundle.main.object(forInfoDictionaryKey: "CFBundleDisplayName") as? String == "Việt Calendar"
        else { return }
        let probe = """
        for (let i = 0; i < 100; i++) {
          if (document.querySelector('.day.current') && typeof window.vietReply === 'function') {
            if (document.querySelector('.brand-name').firstChild.textContent !== 'VIỆT CALENDAR') return false;
            document.querySelector('.day.current:not(.out)').click();
            if (document.getElementById('selectedPanel').hidden) return false;
            const test = JSON.stringify({schema: 1, events: []});
            await Platform.call('save', test);
            return await Platform.call('load') === test;
          }
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        return false;
        """
        webView.callAsyncJavaScript(probe, arguments: [:], in: nil, in: .page,
                                    completionHandler: { result in
            let marker = FileManager.default.temporaryDirectory.appendingPathComponent("calendar-smoke-ok")
            let status: String
            switch result {
            case .success(let value):
                status = (value as? Bool) == true ? "PASS" : "FAIL: calendar or storage mismatch"
            case .failure(let error):
                status = "FAIL: WebKit error " + String((error as NSError).code)
            }
            try? Data(status.utf8).write(to: marker, options: .atomic)
        })
        #endif
    }
}
