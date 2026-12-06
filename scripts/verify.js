#!/usr/bin/env node
/**
 * 题目给出的完整验收序列。
 *
 * 运行：npm run verify
 * 所有断言通过时进程退出码为 0；否则 node:assert 会抛出并以非零码退出。
 */

import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import {
  SampleClock,
  wallClockMsToSamplePoint,
} from '../clock/sample-clock.js';
import {
  SubtitleTrack,
  PRESET_CUES,
} from '../subtitles/index.js';
import { createPresetLineCue } from '../index.js';

export function runAcceptance({ log = console.log } = {}) {
  let checks = 0;

  function check(label, actual, expected) {
    assert.strictEqual(
      actual,
      expected,
      `${label}：期望 ${JSON.stringify(expected)}，实际 ${JSON.stringify(actual)}`,
    );
    checks += 1;
    log(`PASS ${label} -> ${JSON.stringify(actual)}`);
  }

  // 三条字幕严格按甲、乙、丙登记；登记顺序决定重叠时的层级。
  const track = new SubtitleTrack(PRESET_CUES);
  check('登记后的字幕数量', track.size, 3);

  // 固定采样点读数。
  check('采样点 0：只有甲覆盖', track.cursorAt(0), '甲');
  check('采样点 20', track.cursorAt(20), '甲');
  check('采样点 40：甲乙丙同起点重叠，丙最晚登记', track.cursorAt(40), '丙');
  check('采样点 50', track.cursorAt(50), '丙');
  check('采样点 80：丙在结束点让出，乙仍在，甲也仍在', track.cursorAt(80), '乙');

  const wall90Clock = new SampleClock({ speed: 1 });
  check('墙钟 90 毫秒、倍速 1 的采样点', wall90Clock.advance(90), 90);
  check('墙钟 90 毫秒对应的游标', track.cursorAt(wall90Clock.samplePoint), '乙');

  check('采样点 90', track.cursorAt(90), '乙');
  check('采样点 110：甲已结束，乙仍覆盖', track.cursorAt(110), '乙');
  check('采样点 120：乙到达结束点并让出', track.cursorAt(120), '');

  // 倍速为 2 时，墙钟毫秒乘倍速得到采样点。
  check(
    '换算：墙钟 25ms、倍速 2',
    wallClockMsToSamplePoint(25, { speed: 2 }),
    50,
  );
  const fastClockTo50 = new SampleClock({ speed: 2 });
  check('倍速 2：墙钟 25ms 的采样点', fastClockTo50.advance(25), 50);
  check('倍速 2：采样点 50 的游标', track.cursorAt(fastClockTo50.samplePoint), '丙');

  const fastClockTo20 = new SampleClock({ speed: 2 });
  check('倍速 2：墙钟 10ms 的采样点', fastClockTo20.advance(10), 20);
  check('倍速 2：采样点 20 的游标', track.cursorAt(fastClockTo20.samplePoint), '甲');

  // 连续推进展示：倍速把采样点推入 40 的重叠区后，晚登记的丙才盖住甲。
  const crossingClock = new SampleClock({ speed: 2 });
  check('倍速 2：墙钟 19ms 到达采样点 38', crossingClock.advance(19), 38);
  check('进入重叠区前的游标', track.cursorAt(crossingClock.samplePoint), '甲');
  check('倍速 2：再走 1ms 到达采样点 40', crossingClock.advance(1), 40);
  check('进入重叠区后的游标', track.cursorAt(crossingClock.samplePoint), '丙');
  check('倍速 2：继续到采样点 50', crossingClock.advance(5), 50);
  check('重叠区内的游标', track.cursorAt(crossingClock.samplePoint), '丙');

  // 暂停、墙钟继续走、恢复并把倍速放回 1 的完整状态序列。
  const playback = createPresetLineCue();
  playback.clock.advance(50);
  check('播放到暂停前的采样点', playback.samplePoint, 50);
  playback.pause();
  check('暂停时的游标', playback.cursor, '丙');

  check('暂停期间墙钟再走 40ms 后返回的游标', playback.advance(40), '丙');
  check('暂停期间采样点保持 50', playback.samplePoint, 50);
  check('暂停期间游标保持丙', playback.cursor, '丙');

  playback.resume();
  playback.setSpeed(1);
  check('恢复后墙钟再走 30ms 的游标', playback.advance(30), '乙');
  check('恢复后的采样点', playback.samplePoint, 80);
  check('恢复后的游标文字', playback.cursor, '乙');

  // 向后拨回。
  check('从采样点 80 先拨回 50', playback.seek(50), '丙');
  check('从采样点 50 拨回 20', playback.seek(20), '甲');

  // 成片结尾。
  check('直接拨到结尾采样点 120', playback.seek(120), '');
  check('调用 finish 到达结尾', playback.finish(), '');
  check('结尾后的采样点', playback.samplePoint, 120);

  log(`\n全部 ${checks} 项验收断言通过。`);
  return checks;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    runAcceptance();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
