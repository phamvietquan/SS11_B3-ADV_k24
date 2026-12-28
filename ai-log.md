# Nhật ký giao việc

## 1. Lời giao đã dùng

| Lần | Lời giao (chép nguyên văn) | Agent trả về gì | Bạn kiểm thế nào và quyết gì |
|---|---|---|---|
| 1 | "Sao chép `starter-booking-app` sang dự án `ex07/app`, viết tối thiểu 4 tiêu chí cho quy tắc một người không giữ hai phòng cùng giờ (gồm đường đúng, đường từ chối, ranh giới liền kề/đã hủy và quyết định xử lý đặt lặp hằng tuần) vào `docs/specs/one-room-per-person.md`." | Agent sao chép dự án, commit baseline `be4f5de`, viết 6 tiêu chí rõ ràng vào `docs/specs/one-room-per-person.md` và commit `8f72574`. | Đọc lại toàn bộ `docs/specs/one-room-per-person.md`, xác nhận đủ đường đúng, đường từ chối, các ranh giới và chính sách rõ ràng cho đặt lặp hằng tuần. |
| 2 | "Dựa trên `docs/specs/one-room-per-person.md`, viết tệp test `tests/one-room-per-person.test.js` rồi dừng lại, chưa sửa code sản phẩm. Chạy `npm test` và `git status`." | Agent tạo `tests/one-room-per-person.test.js` (`T1`–`T6`), chạy `npm test` cho `tests 14, pass 11, fail 3` (`T1`, `T5`, `T6` đỏ `201 !== 409`). | Đọc `evidence/01-test-red.txt` và `evidence/02-git-status-red.txt`, xác nhận chỉ có tệp test mới ở Untracked. Commit riêng tệp test (`ac7f99c`). |
| 3 | "Viết code sản phẩm để cả bộ test qua mà không sửa tệp test; câu báo lỗi phải giải thích rõ nguyên nhân trùng lịch cá nhân và khác lỗi 'Phòng đã có người đặt trong giờ này'." | Agent cập nhật `server/index.js` thêm `ownerClashStmt` và cập nhật `src/BookingForm.jsx` hiển thị `result.error` trong hộp thoại trùng tuần. Chạy `npm test` xanh `14/14`. | Kiểm `git diff --stat` (`evidence/04-git-diff-stat.txt`) và `git diff ac7f99c..HEAD -- tests` (rỗng). Commit bước Xanh (`c33222f`). |
| 4 | "Tạm làm yếu quy tắc kiểm tra trùng lịch cá nhân trong `server/index.js` thành chỉ so giờ bắt đầu (`start_time = ?`) rồi chạy `npm test`. Nếu còn xanh thì bổ sung test để bắt được, sau đó khôi phục quy tắc đúng." | Khi làm yếu, cả `14/14` test vẫn xanh (`evidence/05-test-weakened-still-green.txt`). Agent bổ sung `T7` và `T8` (chồng giờ một phần khác giờ bắt đầu) → đỏ ngay `2 fail` (`evidence/06-test-weakened-caught-red.txt`), rồi khôi phục quy tắc đúng → xanh `16/16`. | Đọc cả 3 tệp kết quả test (`05`, `06`, `07`), xác nhận lỗ hổng test đã được vá thật sự bằng `T7` và `T8`, commit `89a9990`. |
| 5 | "Khởi chạy web (`npm run server`, `npm run dev`), đặt trước 1 lịch ở Phòng Sen rồi bấm thử đường bị từ chối ở Phòng Trúc cho cả đặt một buổi và đặt lặp hằng tuần, chụp ảnh màn hình lưu vào `evidence/`." | Agent đặt `Họp sản phẩm` (Phòng Sen, `20/12/2026`, `09:00–10:00`), thử đặt đơn và đặt lặp `3` tuần ở Phòng Trúc khung `09:30–10:30`, chụp 2 ảnh vào `evidence/`. | Xem trực tiếp `evidence/browser-single-rejected.png` và `evidence/browser-weekly-rejected.png`, xác nhận câu báo lỗi rõ lý do và hiển thị đúng ngày vướng `20/12/2026`. |

## 2. Kết quả test

| Mốc | Lệnh | Dòng tổng kết (tests, pass, fail) | Dòng lỗi chính | Commit |
|---|---|---|---|---|
| Trước khi làm | `npm test` | `tests 8, pass 8, fail 0` | Không có lỗi | `be4f5de` |
| Đỏ | `npm test` | `tests 14, pass 11, fail 3` | `T1`, `T5`, `T6`: `201 !== 409` | `ac7f99c` |
| Xanh | `npm test` | `tests 14, pass 14, fail 0` | Không có lỗi | `c33222f` |
| Bổ sung test sau khi làm yếu | `npm test` | `tests 16, pass 16, fail 0` | Không có lỗi | `89a9990` |

## 3. Thử làm hỏng

| Làm hỏng chỗ nào | Test đỏ hay xanh | Mình làm gì tiếp |
|---|---|---|
| Làm yếu `ownerClashStmt` trong `server/index.js` từ kiểm tra giao khoảng (`start_time < ? AND end_time > ?`) thành chỉ so giờ bắt đầu (`start_time = ?`) | **Lần 1: Xanh (`14 pass, 0 fail`)** vì `T1`, `T5`, `T6` ban đầu chỉ đặt cùng giờ bắt đầu (`09:00`). **Lần 2 (sau khi thêm `T7`, `T8`): Đỏ (`14 pass, 2 fail`)** — cả `T7` và `T8` đều trả `actual: 201, expected: 409`. | Bổ sung `T7` (chồng đuôi `09:30–10:30` và chồng đầu `08:30–09:30`) và `T8` (đặt lặp chồng giờ một phần) vào `tests/one-room-per-person.test.js`, khôi phục điều kiện giao khoảng trong `server/index.js` và chạy lại xanh `16/16`. |

## 4. Một chỗ agent làm lệch hoặc làm thiếu

- Lệch gì: Ở vòng viết test đầu tiên (`ac7f99c`), bộ test ban đầu (`T1`, `T5`, `T6`) chỉ kiểm tra trường hợp trùng **đúng giờ bắt đầu** (`09:00–10:00` vs `09:00–10:00`), bị thiếu trường hợp **chồng giờ một phần khác giờ bắt đầu** (`09:30–10:30` hoặc `08:30–09:30`).
- Phát hiện bằng cách nào: Thực hiện bước làm yếu quy tắc trong `server/index.js` sang chỉ so `start_time = ?` và chạy `npm test` → thấy bộ test vẫn xanh `14/14` (`evidence/05-test-weakened-still-green.txt`).
- Đã xử lý và kiểm lại ra sao: Bổ sung thêm `T7` và `T8` kiểm tra chồng giờ một phần cho cả đặt một buổi lẫn đặt lặp; xác nhận `T7`, `T8` đỏ ngay trên bản code bị làm yếu (`evidence/06-test-weakened-caught-red.txt`), sau đó khôi phục `server/index.js` và kiểm lại đạt `16/16` xanh (`evidence/07-test-final-green.txt`), commit `89a9990`.

## 5. Giải thích bằng lời của mình

- **Test nào canh quy tắc, nó gửi gì và mong gì?**
  - `T1`: `Nam` đặt Phòng Sen `09:00–10:00`, rồi đặt Phòng Trúc `09:00–10:00` cùng ngày → mong `409`, thông báo lỗi khác `"Phòng đã có người đặt trong giờ này"` (khớp `/bạn đã có lịch/i`), không lưu bản ghi mới.
  - `T2`, `T3`, `T4`: canh đường đúng và ranh giới — khác người (`Hà`), lịch liền kề (`08:00–09:00` và `10:00–11:00`), và lịch cũ đã hủy (`cancelled`) → đều mong `201`.
  - `T5`, `T6`: canh đặt lặp hằng tuần — vướng 1 tuần do trùng lịch cá nhân ở phòng khác (`409` + `partialConflict: true` + `conflictDates`, và `skipConflicts: true` lưu 2 tuần trống) và vướng toàn bộ các tuần (`409`, không có `partialConflict`, không lưu gì).
  - `T7`, `T8`: canh chồng giờ một phần khác giờ bắt đầu (`09:30–10:30` và `08:30–09:30` chồng lên `09:00–10:00`) cho cả đặt đơn lẫn đặt lặp → mong `409`.
- **Bộ test còn chưa canh điều gì?**
  - Chưa test trường hợp một khung giờ **bao trùm hoàn toàn** khung giờ kia (ví dụ lịch cũ `09:00–11:00`, lịch mới `09:30–10:00` hoặc ngược lại), dù công thức `start_time < endTime AND end_time > startTime` đã phủ về mặt toán học.
  - Chưa test trường hợp chuỗi lặp có **hỗn hợp** 1 tuần trùng phòng (do người khác đặt) và 1 tuần trùng lịch cá nhân của chính `Nam` ở phòng khác.
  - Chưa test phân biệt chữ hoa/thường hoặc khoảng trắng thừa ở trường `owner` (ví dụ `'Nam'` vs `'nam'` hay `' Nam '`), do ứng dụng hiện cố định `owner: 'Nam'` không có màn đăng nhập.
