import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {startTestServer} from './support/app-server.js';

let app;
before(async () => { app = await startTestServer(); });
after(async () => { await app.stop(); });

test('T1: cùng một người không giữ hai phòng cùng giờ, báo lỗi khác lỗi trùng phòng', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', date: '2099-07-01', startTime: '09:00', endTime: '10:00', title: 'Họp phòng Sen'})).status,
    201,
  );

  const response = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-07-01',
    startTime: '09:00',
    endTime: '10:00',
    title: 'Họp phòng Trúc cùng giờ',
  });

  assert.equal(response.status, 409);
  assert.ok(response.body.error, 'Phải có câu báo lỗi cho người dùng');
  assert.notEqual(response.body.error, 'Phòng đã có người đặt trong giờ này');
  assert.match(response.body.error, /bạn đã có lịch/i);

  const saved = (await app.listBookings()).filter((item) => item.title === 'Họp phòng Trúc cùng giờ');
  assert.equal(saved.length, 0);
});

test('T2: người khác vẫn đặt được phòng khác trong cùng khung giờ', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', date: '2099-07-02', startTime: '09:00', endTime: '10:00', title: 'Nam giữ Sen'})).status,
    201,
  );

  const response = await app.book({
    roomId: 2,
    owner: 'Hà',
    date: '2099-07-02',
    startTime: '09:00',
    endTime: '10:00',
    title: 'Hà giữ Trúc',
  });

  assert.equal(response.status, 201);
});

test('T3: cùng một người đặt hai phòng ở hai khung giờ liền kề thì được', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', date: '2099-07-03', startTime: '09:00', endTime: '10:00', title: 'Ca 1 Sen'})).status,
    201,
  );

  const afterSlot = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-07-03',
    startTime: '10:00',
    endTime: '11:00',
    title: 'Ca 2 Trúc',
  });
  assert.equal(afterSlot.status, 201);

  const beforeSlot = await app.book({
    roomId: 3,
    owner: 'Nam',
    date: '2099-07-03',
    startTime: '08:00',
    endTime: '09:00',
    title: 'Ca 0 Mai',
  });
  assert.equal(beforeSlot.status, 201);
});

test('T4: lịch cũ ở phòng khác đã hủy thì không chặn đặt mới cùng giờ', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', date: '2099-07-04', startTime: '09:00', endTime: '10:00', title: 'Sẽ hủy ở Sen'})).status,
    201,
  );

  const existing = (await app.listBookings()).find((item) => item.title === 'Sẽ hủy ở Sen');
  assert.equal((await app.api(`/api/bookings/${existing.id}/cancel`, 'PATCH', {scope: 'single'})).status, 200);

  const response = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-07-04',
    startTime: '09:00',
    endTime: '10:00',
    title: 'Đặt lại ở Trúc',
  });
  assert.equal(response.status, 201);
});

test('T5: đặt lặp hằng tuần vướng một tuần do trùng lịch cá nhân ở phòng khác thì báo ngày vướng, chưa lưu gì; bỏ qua tuần vướng thì lưu phần còn lại', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', date: '2099-07-12', startTime: '09:00', endTime: '10:00', title: 'Lịch cá nhân tuần 2'})).status,
    201,
  );

  const rejected = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-07-05',
    startTime: '09:00',
    endTime: '10:00',
    title: 'Chuỗi vướng cá nhân',
    repeatWeekly: true,
    weeks: 3,
  });

  assert.equal(rejected.status, 409);
  assert.equal(rejected.body.partialConflict, true);
  assert.deepEqual(rejected.body.conflictDates, ['2099-07-12']);
  assert.deepEqual(rejected.body.availableDates, ['2099-07-05', '2099-07-19']);
  assert.match(rejected.body.error, /bạn đã có lịch/i);
  assert.equal((await app.listBookings()).filter((item) => item.title === 'Chuỗi vướng cá nhân').length, 0);

  const skipped = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-07-05',
    startTime: '09:00',
    endTime: '10:00',
    title: 'Chuỗi vướng cá nhân',
    repeatWeekly: true,
    weeks: 3,
    skipConflicts: true,
  });

  assert.equal(skipped.status, 201);
  assert.deepEqual(skipped.body.dates, ['2099-07-05', '2099-07-19']);
});

test('T6: đặt lặp hằng tuần vướng toàn bộ các tuần do trùng lịch cá nhân ở phòng khác thì từ chối 409 và không lưu', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', date: '2099-08-03', startTime: '14:00', endTime: '15:00', title: 'Chuỗi gốc phòng Sen', repeatWeekly: true, weeks: 2})).status,
    201,
  );

  const response = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-08-03',
    startTime: '14:00',
    endTime: '15:00',
    title: 'Chuỗi trùng toàn bộ ở Trúc',
    repeatWeekly: true,
    weeks: 2,
  });

  assert.equal(response.status, 409);
  assert.notEqual(response.body.partialConflict, true);
  assert.match(response.body.error, /bạn đã có lịch/i);
  assert.equal((await app.listBookings()).filter((item) => item.title === 'Chuỗi trùng toàn bộ ở Trúc').length, 0);
});

test('T7: đặt chồng giờ một phần (khác giờ bắt đầu) ở phòng khác vẫn bị từ chối', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', date: '2099-08-20', startTime: '09:00', endTime: '10:00', title: 'Lịch gốc 9h-10h'})).status,
    201,
  );

  const overlapLater = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-08-20',
    startTime: '09:30',
    endTime: '10:30',
    title: 'Chồng đuôi 9h30-10h30',
  });
  assert.equal(overlapLater.status, 409);
  assert.match(overlapLater.body.error, /bạn đã có lịch/i);

  const overlapEarlier = await app.book({
    roomId: 3,
    owner: 'Nam',
    date: '2099-08-20',
    startTime: '08:30',
    endTime: '09:30',
    title: 'Chồng đầu 8h30-9h30',
  });
  assert.equal(overlapEarlier.status, 409);
  assert.match(overlapEarlier.body.error, /bạn đã có lịch/i);
});

test('T8: đặt lặp hằng tuần chồng giờ một phần (khác giờ bắt đầu) ở phòng khác vẫn báo vướng', async () => {
  assert.equal(
    (await app.book({roomId: 1, owner: 'Nam', date: '2099-09-08', startTime: '09:00', endTime: '10:00', title: 'Chặn lặp chồng một phần'})).status,
    201,
  );

  const response = await app.book({
    roomId: 2,
    owner: 'Nam',
    date: '2099-09-01',
    startTime: '09:30',
    endTime: '10:30',
    title: 'Chuỗi chồng một phần',
    repeatWeekly: true,
    weeks: 3,
  });

  assert.equal(response.status, 409);
  assert.equal(response.body.partialConflict, true);
  assert.deepEqual(response.body.conflictDates, ['2099-09-08']);
  assert.match(response.body.error, /bạn đã có lịch/i);
});
