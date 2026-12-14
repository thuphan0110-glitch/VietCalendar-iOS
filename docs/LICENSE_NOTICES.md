# Thành phần và quyền sử dụng

Chủ dự án cung cấp mã 1.0.0, dữ liệu, logo và ảnh. Chưa có chứng từ cấp quyền phân phối công khai hoặc tra cứu nhãn hiệu trong gói đầu vào. Giữ nguyên quyền hiện có. Không tự gán giấy phép nguồn mở cho sản phẩm.

- **Web** không nhúng thư viện JavaScript ngoài. SVG Solar & Lunar dùng trực tiếp. Logo chữ trong bộ gốc đã chuyển nét từ Noto Sans theo hướng dẫn thương hiệu. Giao diện dùng font hệ thống. Không đóng gói phông chữ rời. Xem [SIL OFL](https://openfontlicense.org/).
- **iOS** chỉ tham chiếu UIKit, WebKit, Foundation và UniformTypeIdentifiers của Apple. Không dùng Swift Package bên ngoài. Công cụ và phân phối phụ thuộc [thỏa thuận Apple](https://developer.apple.com/support/terms/).
- **Thiên văn** dùng nguyên bảng kết quả đã có trong 1.0.0. [Swiss Ephemeris](https://www.astro.com/swisseph/swephinfo_e.htm) nêu lựa chọn AGPL hoặc Professional. [pyswisseph](https://github.com/astrorigin/pyswisseph) công bố AGPL-3.0. Không có hai thư viện này trong runtime hay gói mã nguồn. Không cài hoặc chạy chúng khi build. Việc chỉ dùng bảng kết quả không tự xác lập quyền phân phối. Trước phát hành thương mại, xác minh điều khoản áp dụng cho công cụ, dữ liệu dẫn xuất và quyền của chủ dự án. Không mặc nhiên coi giấy phép thương mại của Swiss Ephemeris áp dụng cho cả wrapper.
- Kiểm thử dùng Python, Node.js, Playwright và Swift. Các công cụ này không nằm trong ứng dụng.
