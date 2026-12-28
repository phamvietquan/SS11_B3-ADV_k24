# Quy tắc nghiệp vụ: Một người không giữ hai phòng cùng giờ (`one-room-per-person`)

## 1. Bối cảnh & Vấn đề

Hiện tại ứng dụng chỉ kiểm tra trùng giờ trong **cùng một phòng** (`room_id`). Do đó cùng một người (ví dụ `Nam`) có thể đặt đồng thời `Phòng Sen` và `Phòng Trúc` trong cùng khung giờ, gây lãng phí phòng họp khi người đặt chỉ có thể tham gia một cuộc họp tại một thời điểm.

## 2. Quy tắc tổng quát

1. Một người (`owner`) không được giữ hai lịch đang ở trạng thái **`Đã đặt` (`booked`)** có khung giờ **chồng nhau** (`startTime < existing.endTime && endTime > existing.startTime`) trong cùng một ngày, kể cả khi đặt ở **phòng khác**.
2. **Lịch liền kề** (ví dụ `09:00–10:00` và `10:00–11:00`) **không tính** là chồng giờ.
3. **Lịch đã hủy (`cancelled`)** **không tính** là đang giữ chỗ.
4. Người khác (`owner` khác) vẫn đặt được phòng khác trong cùng khung giờ bình thường.
5. Thông báo lỗi khi bị từ chối vì trùng lịch cá nhân phải giải thích rõ nguyên nhân cho người dùng và **khác** với lỗi `"Phòng đã có người đặt trong giờ này"`:
   - Đặt một buổi: `Bạn đã có lịch đặt khác trong khung giờ này` (HTTP `409`).
   - Đặt lặp hằng tuần bị vướng một phần: `Bạn đã có lịch đặt khác trong khung giờ này ở một số tuần` (HTTP `409`, `partialConflict: true`).
   - Đặt lặp hằng tuần bị vướng toàn bộ các tuần: `Bạn đã có lịch đặt khác trong khung giờ này ở tất cả các tuần được chọn` (HTTP `409`).

## 3. Quyết định xử lý cho đặt lặp hằng tuần

Khi đặt chuỗi lặp hằng tuần (`repeatWeekly: true`), mỗi tuần trong chuỗi được kiểm tra cả hai điều kiện: trùng phòng (`room_id`) và trùng lịch cá nhân (`owner`) ở bất kỳ phòng nào.

- **Một số tuần bị vướng, còn ít nhất 1 tuần trống:**
  - Nếu `skipConflicts = false` (mặc định): chưa lưu buổi nào; trả HTTP `409` kèm `partialConflict: true`, danh sách `conflictDates`, `availableDates`, và thông báo lỗi phân biệt rõ nếu nguyên nhân là trùng lịch cá nhân (`Bạn đã có lịch đặt khác trong khung giờ này ở một số tuần`).
  - Nếu người dùng chọn **"Đặt các tuần còn trống"** (`skipConflicts = true`): chỉ lưu các tuần không bị vướng (`availableDates`) và bỏ qua các tuần bị vướng.
- **Tất cả các tuần đều bị vướng:** Trả HTTP `409`, không lưu buổi nào; nếu có tuần bị vướng do trùng lịch cá nhân và không có tuần nào trống thì báo rõ lý do (`Bạn đã có lịch đặt khác trong khung giờ này ở tất cả các tuần được chọn`).

## 4. Tiêu chí nghiệm thu (6 tiêu chí)

1. **Tiêu chí 1 (Đường từ chối — cùng người, khác phòng, chồng giờ):**
   `Nam` đã đặt `Phòng Sen` khung `09:00–10:00`. Khi `Nam` đặt thêm `Phòng Trúc` cùng ngày có khung giờ chồng lên `09:00–10:00` (trùng hoàn toàn hoặc chồng một phần), máy chủ từ chối với HTTP `409`, không lưu lịch mới, và trả câu báo lỗi giải thích rõ lý do (`Bạn đã có lịch đặt khác trong khung giờ này`), khác với `"Phòng đã có người đặt trong giờ này"`.
2. **Tiêu chí 2 (Đường đúng — khác người, khác phòng, cùng giờ):**
   `Nam` đã đặt `Phòng Sen` khung `09:00–10:00`. Khi `Hà` đặt `Phòng Trúc` cùng ngày khung `09:00–10:00`, máy chủ chấp nhận với HTTP `201` và lưu bình thường.
3. **Tiêu chí 3 (Ranh giới — cùng người, khác phòng, lịch liền kề):**
   `Nam` đã đặt `Phòng Sen` khung `09:00–10:00`. Khi `Nam` đặt `Phòng Trúc` cùng ngày khung liền kề `10:00–11:00` (hoặc `08:00–09:00`), máy chủ chấp nhận với HTTP `201`.
4. **Tiêu chí 4 (Ranh giới — lịch cũ đã hủy):**
   `Nam` đã đặt `Phòng Sen` khung `09:00–10:00` nhưng sau đó đã **hủy** (`status = 'cancelled'`). Khi `Nam` đặt `Phòng Trúc` cùng ngày khung `09:00–10:00`, máy chủ chấp nhận với HTTP `201`.
5. **Tiêu chí 5 (Đặt lặp hằng tuần — vướng một tuần do trùng lịch cá nhân ở phòng khác):**
   `Nam` đã có lịch `Phòng Sen` vào tuần thứ 2 của chuỗi. Khi `Nam` đặt chuỗi lặp 3 tuần tại `Phòng Trúc` cùng khung giờ (`skipConflicts = false`), máy chủ trả HTTP `409` với `partialConflict: true`, `conflictDates` chứa đúng tuần thứ 2, câu báo lỗi nêu rõ lý do trùng lịch cá nhân, và chưa lưu buổi nào. Khi gửi lại với `skipConflicts = true`, chỉ lưu đúng 2 tuần còn trống.
6. **Tiêu chí 6 (Đặt lặp hằng tuần — vướng toàn bộ các tuần do trùng lịch cá nhân ở phòng khác):**
   `Nam` đã có lịch `Phòng Sen` ở tất cả các tuần của chuỗi. Khi `Nam` đặt chuỗi lặp tại `Phòng Trúc` cùng khung giờ, máy chủ trả HTTP `409`, không có `partialConflict`, báo lỗi rõ lý do trùng lịch cá nhân và không lưu buổi nào.
