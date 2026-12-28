# Bài tập 07: Một người giữ hai phòng cùng giờ (`ex07/app`)

## 1. Viết tiêu chí vào `docs/specs/one-room-per-person.md`

Đã ghi đầy đủ **6 tiêu chí** (vượt yêu cầu tối thiểu 4 tiêu chí), bao gồm đường đúng, đường từ chối, các ranh giới (liền kề, lịch đã hủy, khác người) và quyết định xử lý khi đặt lặp hằng tuần trong tệp `docs/specs/one-room-per-person.md` (commit `8f72574`):

1. **Tiêu chí 1 (Đường từ chối — cùng người, khác phòng, chồng giờ):** Từ chối HTTP `409`, không lưu, báo lỗi rõ nguyên nhân (`Bạn đã có lịch đặt khác trong khung giờ này`) — khác hẳn lỗi `"Phòng đã có người đặt trong giờ này"`.
2. **Tiêu chí 2 (Đường đúng — khác người, khác phòng, cùng giờ):** Chấp nhận HTTP `201`.
3. **Tiêu chí 3 (Ranh giới — cùng người, khác phòng, lịch liền kề):** Chấp nhận HTTP `201`.
4. **Tiêu chí 4 (Ranh giới — lịch cũ đã hủy):** Chấp nhận HTTP `201`.
5. **Tiêu chí 5 (Đặt lặp hằng tuần — vướng một phần):** Trả HTTP `409` kèm `partialConflict: true`, liệt kê `conflictDates`, chưa lưu gì và báo lỗi rõ do trùng lịch cá nhân (`Bạn đã có lịch đặt khác trong khung giờ này ở một số tuần`); khi gửi `skipConflicts: true` thì chỉ lưu các tuần trống.
6. **Tiêu chí 6 (Đặt lặp hằng tuần — vướng toàn bộ các tuần):** Trả HTTP `409`, không lưu gì, báo lỗi rõ (`Bạn đã có lịch đặt khác trong khung giờ này ở tất cả các tuần được chọn`).

---

## 2. Bước Đỏ (Red) — Viết test và commit riêng tệp test

Tạo tệp `tests/one-room-per-person.test.js` (`T1`–`T6`), chưa sửa code sản phẩm. Chạy `npm test` (`evidence/01-test-red.txt`): `tests 14, pass 11, fail 3`.

| Test | Kết quả ở bước Đỏ | Lý do đỏ / Giải thích |
|---|---|---|
| `T1` (cùng người, khác phòng, cùng giờ) | **Đỏ (`not ok 9`)** | `Expected values to be strictly equal: 201 !== 409` (`actual: 201, expected: 409`) — máy chủ vẫn cho Nam đặt Phòng Trúc dù đang giữ Phòng Sen. |
| `T2` (khác người, khác phòng, cùng giờ) | Qua (`ok 10`) | Đường đúng vốn đã được phép, đóng vai trò chốt chống hồi quy. |
| `T3` (cùng người, liền kề `08:00–09:00`, `10:00–11:00`) | Qua (`ok 11`) | Ranh giới liền kề vốn đã được phép, chốt chống hồi quy. |
| `T4` (lịch cũ đã hủy) | Qua (`ok 12`) | Ranh giới lịch đã hủy vốn đã được phép, chốt chống hồi quy. |
| `T5` (đặt lặp vướng 1 tuần do trùng lịch cá nhân) | **Đỏ (`not ok 13`)** | `201 !== 409` — máy chủ đặt luôn cả 3 tuần mà không phát hiện tuần 2 trùng lịch cá nhân của Nam ở Phòng Sen. |
| `T6` (đặt lặp vướng toàn bộ các tuần) | **Đỏ (`not ok 14`)** | `201 !== 409` — máy chủ cho phép đặt đè toàn bộ chuỗi ở Phòng Trúc. |

- Kiểm tra `git status` (`evidence/02-git-status-red.txt`) xác nhận `tests/one-room-per-person.test.js` ở mục Untracked, sau đó commit riêng tệp test tại `ac7f99c`.

---

## 3. Bước Xanh (Green) — Viết code sản phẩm, không sửa tệp test

- **Thay đổi trong `server/index.js`:** Bổ sung truy vấn `ownerClashStmt` kiểm tra `owner = ? AND date = ? AND status = 'booked' AND start_time < ? AND end_time > ?` cho cả đặt một buổi và đặt lặp hằng tuần, trả câu báo lỗi riêng phân biệt rõ với lỗi trùng phòng.
- **Thay đổi trong `src/BookingForm.jsx`:** Hiển thị `result.error` ngay trong hộp thoại trùng lịch tuần (`conflictModal`) để người dùng thấy rõ nguyên nhân là trùng lịch cá nhân chứ không chỉ trùng phòng.
- **Kiểm tra `git diff --stat` (`evidence/04-git-diff-stat.txt`):**
  ```text
   server/index.js     | 24 +++++++++++++++++++++---
   src/BookingForm.jsx |  5 ++++-
   2 files changed, 25 insertions(+), 4 deletions(-)
  ```
- **Kiểm tra không sửa test:** `git diff ac7f99c..HEAD -- tests` trả về rỗng.
- **Kết quả `npm test` (`evidence/03-test-green.txt`):** `tests 14, pass 14, fail 0`. Commit tại `c33222f`.

---

## 4. Làm yếu quy tắc (mutation test) và bổ sung test

| Mốc thử nghiệm | Mô tả thay đổi | Kết quả `npm test` | Bằng chứng |
|---|---|---|---|
| Làm yếu quy tắc | Sửa `ownerClashStmt` trong `server/index.js` từ `start_time < ? AND end_time > ?` thành **chỉ so giờ bắt đầu** (`start_time = ?`) | **Vẫn xanh (`14 pass, 0 fail`)!** Lộ lỗ hổng: bộ test ban đầu (`T1`, `T5`, `T6`) chỉ kiểm tra trường hợp cùng giờ bắt đầu (`09:00` vs `09:00`), chưa canh chồng giờ một phần. | `evidence/05-test-weakened-still-green.txt` |
| Bổ sung test `T7`, `T8` | Thêm `T7` (chồng đuôi `09:30–10:30` và chồng đầu `08:30–09:30` lên `09:00–10:00` ở phòng khác) và `T8` (đặt lặp chồng giờ một phần) vào `tests/one-room-per-person.test.js`, giữ nguyên code đang bị làm yếu | **Đỏ ngay (`14 pass, 2 fail`)!** Cả `T7` và `T8` đều bắt được lỗi (`actual: 201, expected: 409`). | `evidence/06-test-weakened-caught-red.txt` |
| Khôi phục quy tắc đầy đủ | Hoàn tác `server/index.js` về kiểm tra chồng khoảng giờ (`start_time < ? AND end_time > ?`), commit bổ sung `T7`, `T8` (`89a9990`) | **Xanh toàn bộ (`16 pass, 0 fail`)**. | `evidence/07-test-final-green.txt` |

---

## 5. Kiểm thử trên web đường bị từ chối (đặt một buổi & đặt lặp)

Khởi chạy `npm run server` (`5191`) và `npm run dev` (`http://localhost:5190`), đặt trước 1 lịch cho `Nam`: **Phòng Sen**, `20/12/2026`, `09:00–10:00` (`Họp sản phẩm`), sau đó thử hai đường bị từ chối ở **Phòng Trúc** khung `09:30–10:30` (chồng một phần):

| Đường bị từ chối | Dữ liệu thử trên web | Phản hồi hiển thị trên web | Ảnh chụp màn hình |
|---|---|---|---|
| **Đặt một buổi** | Phòng Trúc, `Họp kỹ thuật`, `20/12/2026`, `09:30–10:30`, không lặp | Hiện thông báo lỗi màu đỏ dưới form: `Bạn đã có lịch đặt khác trong khung giờ này` (HTTP `409`) | `evidence/browser-single-rejected.png` |
| **Đặt lặp hằng tuần** | Phòng Trúc, `Họp lặp tuần`, `20/12/2026`, `09:30–10:30`, lặp `3` tuần | Mở hộp thoại `Trùng lịch một số tuần` nêu rõ `Bạn đã có lịch đặt khác trong khung giờ này ở một số tuần (09:30–10:30):`, liệt kê ngày vướng `20/12/2026`, cho chọn `Hủy thao tác` hoặc `Đặt các tuần còn trống` (HTTP `409`) | `evidence/browser-weekly-rejected.png` |

![Đường từ chối khi đặt một buổi chồng giờ ở phòng khác](evidence/browser-single-rejected.png)

![Đường từ chối khi đặt lặp hằng tuần bị vướng lịch cá nhân ở phòng khác](evidence/browser-weekly-rejected.png)
