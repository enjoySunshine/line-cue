import test from 'node:test';
import assert from 'node:assert/strict';

import { SampleClock, wallClockMsToSamplePoint } from '../clock/sample-clock.js';
import { SubtitleTrack } from '../subtitles/subtitle-track.js';
import { PRESET_CUES } from '../subtitles/preset-cues.js';
import { createPresetLineCue, LineCue } from '../index.js';
import { runAcceptance } from '../scripts/verify.js';

test('题目给出的完整验收序列全部通过', () => {
  assert.equal(runAcceptance({ log: () => {} }), 35);
});

test('固定采样点的游标文字符合甲、丙、乙、乙、空字符串', () => {
  const track = new SubtitleTrack(PRESET_CUES);

  assert.equal(track.cursorAt(0), '甲');
  assert.equal(track.cursorAt(20), '甲');
  assert.equal(track.cursorAt(50), '丙');
  assert.equal(track.cursorAt(90), '乙');
  assert.equal(track.cursorAt(110), '乙');
  assert.equal(track.cursorAt(120), '');
});

test('结束点是左闭右开区间的右端，字幕在结束点让出', () => {
  const track = new SubtitleTrack([
    { text: '甲', start: 0, end: 100 },
    { text: '乙', start: 40, end: 120 },
    { text: '丙', start: 40, end: 80 },
  ]);

  assert.equal(track.cursorAt(80), '乙'); // 丙的结束点
  assert.equal(track.activeCueAt(80).text, '乙');
  assert.equal(track.cursorAt(100), '乙'); // 甲的结束点
  assert.equal(track.cursorAt(120), ''); // 乙的结束点
});

test('同一采样起点上，晚登记的字幕盖住先登记的字幕', () => {
  const track = new SubtitleTrack();
  track.register({ text: '先', start: 40, end: 80 });
  track.register({ text: '后', start: 40, end: 80 });

  assert.equal(track.cursorAt(40), '后');
  assert.equal(track.cursorAt(79), '后');
  assert.equal(track.cursorAt(80), '');
  assert.deepEqual(track.cues.map((cue) => cue.sequence), [0, 1]);
});

test('倍速只改变墙钟到采样点的换算，不改变字幕裁决规则', () => {
  assert.equal(wallClockMsToSamplePoint(25, { speed: 2 }), 50);
  assert.equal(wallClockMsToSamplePoint(10, { speed: 2 }), 20);

  const track = new SubtitleTrack(PRESET_CUES);
  const clock = new SampleClock({ speed: 2 });

  assert.equal(clock.advance(25), 50);
  assert.equal(track.cursorAt(clock.samplePoint), '丙');

  clock.seek(0);
  assert.equal(clock.advance(10), 20);
  assert.equal(track.cursorAt(clock.samplePoint), '甲');
});

test('暂停期间墙钟前进不会推进采样点，恢复后按新倍速推进', () => {
  const player = createPresetLineCue();

  assert.equal(player.clock.advance(50), 50);
  assert.equal(player.cursor, '丙');

  player.pause();
  assert.equal(player.advance(40), '丙');
  assert.equal(player.samplePoint, 50);
  assert.equal(player.cursor, '丙');

  player.resume();
  player.setSpeed(1);
  assert.equal(player.advance(30), '乙');
  assert.equal(player.samplePoint, 80);
});

test('可以从采样点 50 向后拨回 20', () => {
  const player = createPresetLineCue();

  assert.equal(player.seek(50), '丙');
  assert.equal(player.seek(20), '甲');
  assert.equal(player.samplePoint, 20);
});

test('成片结束时游标停在空字符串', () => {
  const player = createPresetLineCue();

  assert.equal(player.seek(120), '');
  assert.equal(player.cursor, '');
  assert.equal(player.finish(), '');
  assert.equal(player.samplePoint, 120);
});

test('LineCue 允许注入独立时钟和字幕轨', () => {
  const clock = new SampleClock({ speed: 1 });
  const track = new SubtitleTrack([{ text: 'X', start: 0, end: 10 }]);
  const player = new LineCue({ clock, track });

  assert.equal(player.advance(5), 'X');
  player.pause();
  assert.equal(player.advance(100), 'X');
  assert.equal(player.samplePoint, 5);
  player.seek(10);
  assert.equal(player.cursor, '');
});

test('非法时间参数会抛出明确错误', () => {
  assert.throws(() => new SampleClock({ speed: 0 }), /positive/);
  assert.throws(() => new SampleClock().advance(-1), /non-negative/);
  assert.throws(
    () => new SubtitleTrack([{ text: '坏', start: 10, end: 10 }]),
    /end must be greater than start/,
  );
});
