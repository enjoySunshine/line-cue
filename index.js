/**
 * line-cue：采样点时钟 + 字幕重叠裁决。
 *
 * 时钟位于 `clock/`，只计算采样点；字幕位于 `subtitles/`，只决定
 * 当前采样点上哪条已登记字幕盖住其他字幕。
 */

import { SampleClock } from './clock/sample-clock.js';
import {
  SubtitleTrack,
  PRESET_CUES,
} from './subtitles/index.js';

export {
  DEFAULT_SAMPLE_RATE,
  SampleClock,
  SampleClock as Clock,
  wallClockMsToSamplePoint,
} from './clock/index.js';
export {
  SubtitleTrack,
  PRESET_CUES,
  createPresetSubtitleTrack,
} from './subtitles/index.js';

export class LineCue {
  /**
   * @param {object} [options]
   * @param {SampleClock} [options.clock] 采样时钟
   * @param {SubtitleTrack} [options.track] 字幕轨
   */
  constructor({ clock = new SampleClock(), track = new SubtitleTrack() } = {}) {
    this.clock = clock;
    this.track = track;
  }

  /** 按顺序登记一条字幕。 */
  registerCue(cue, start, end) {
    return this.track.register(cue, start, end);
  }

  /** 登记题目中的甲、乙、丙三条字幕。 */
  registerPresetCues() {
    for (const cue of PRESET_CUES) {
      this.track.register({ ...cue });
    }
    return this;
  }

  get samplePoint() {
    return this.clock.samplePoint;
  }

  /** 当前采样点上的游标文字。 */
  get cursor() {
    return this.track.cursorAt(this.clock.samplePoint);
  }

  /** 读取任意采样点的游标文字，不移动时钟。 */
  cursorAt(samplePoint) {
    return this.track.cursorAt(samplePoint);
  }

  setSpeed(speed) {
    this.clock.setSpeed(speed);
    return this;
  }

  pause() {
    this.clock.pause();
    return this;
  }

  resume() {
    this.clock.resume();
    return this;
  }

  /** 拨到指定采样点；返回当前游标文字，便于直接断言。 */
  seek(samplePoint) {
    this.clock.seek(samplePoint);
    return this.cursor;
  }

  /** 墙钟前进指定毫秒；返回推进后的游标文字。 */
  advance(wallClockMs) {
    this.clock.advance(wallClockMs);
    return this.cursor;
  }

  /** 成片结束：拨到最后一条字幕的结束点，游标应让出为空字符串。 */
  finish() {
    this.clock.seek(this.track.end);
    return this.cursor;
  }
}

/** 创建一个已经登记甲、乙、丙的完整 line-cue 实例。 */
export function createPresetLineCue(options = {}) {
  const clock = options.clock ?? new SampleClock({
    sampleRate: options.sampleRate ?? 1000,
    speed: options.speed ?? 1,
    position: options.position ?? 0,
    playing: options.playing ?? true,
  });
  const track = options.track ?? new SubtitleTrack(PRESET_CUES);
  return new LineCue({ clock, track });
}

export default LineCue;
