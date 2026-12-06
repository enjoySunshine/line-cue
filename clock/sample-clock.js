/**
 * 采样时钟。
 *
 * 时钟只负责把墙钟时间换算成采样点，不判断任何字幕的覆盖关系。
 * 采样率为 1000 Hz 时，1 毫秒正好是 1 个采样；播放倍速会放大推进量。
 */

export const DEFAULT_SAMPLE_RATE = 1000;

function assertPositiveFiniteNumber(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new TypeError(`${name} must be a positive finite number`);
  }
}

function assertNonNegativeFiniteNumber(value, name) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new TypeError(`${name} must be a non-negative finite number`);
  }
}

/**
 * 将一段墙钟毫秒换算为采样点增量。
 *
 * @param {number} wallClockMs 墙钟经过的毫秒数
 * @param {{sampleRate?: number, speed?: number}} [options]
 * @returns {number}
 */
export function wallClockMsToSamplePoint(
  wallClockMs,
  { sampleRate = DEFAULT_SAMPLE_RATE, speed = 1 } = {},
) {
  assertNonNegativeFiniteNumber(wallClockMs, 'wallClockMs');
  assertPositiveFiniteNumber(sampleRate, 'sampleRate');
  assertPositiveFiniteNumber(speed, 'speed');

  return (wallClockMs * sampleRate) / 1000 * speed;
}

export class SampleClock {
  /**
   * @param {object} [options]
   * @param {number} [options.sampleRate=1000] 每秒采样数
   * @param {number} [options.speed=1] 播放倍速
   * @param {number} [options.position=0] 初始采样点
   * @param {boolean} [options.playing=true] 是否正在播放
   */
  constructor({
    sampleRate = DEFAULT_SAMPLE_RATE,
    speed = 1,
    position = 0,
    playing = true,
  } = {}) {
    assertPositiveFiniteNumber(sampleRate, 'sampleRate');
    assertPositiveFiniteNumber(speed, 'speed');
    assertNonNegativeFiniteNumber(position, 'position');

    this.sampleRate = sampleRate;
    this.speed = speed;
    this.position = position;
    this.playing = playing;
  }

  /** 当前采样点。 */
  get samplePoint() {
    return this.position;
  }

  /** 兼容“游标读取当前采样点”的命名。 */
  get currentSample() {
    return this.position;
  }

  /** 修改倍速；不会改变已经到达的采样点。 */
  setSpeed(speed) {
    assertPositiveFiniteNumber(speed, 'speed');
    this.speed = speed;
    return this;
  }

  /** 暂停后，墙钟继续前进也不会推进采样点。 */
  pause() {
    this.playing = false;
    return this;
  }

  /** 恢复播放。 */
  resume() {
    this.playing = true;
    return this;
  }

  /** 播放控制别名。 */
  play() {
    return this.resume();
  }

  /** 直接拨到指定采样点。 */
  seek(samplePoint) {
    assertNonNegativeFiniteNumber(samplePoint, 'samplePoint');
    this.position = samplePoint;
    return this;
  }

  /**
   * 墙钟前进 wallClockMs 毫秒。
   *
   * 暂停时只记录这一段墙钟时间的经过，但采样点保持不变。
   *
   * @param {number} wallClockMs
   * @returns {number} 当前采样点
   */
  advance(wallClockMs) {
    assertNonNegativeFiniteNumber(wallClockMs, 'wallClockMs');

    if (this.playing) {
      this.position += wallClockMsToSamplePoint(wallClockMs, {
        sampleRate: this.sampleRate,
        speed: this.speed,
      });
    }

    return this.position;
  }

  /** 计算当前倍速下，给定墙钟毫秒对应的采样点增量。 */
  convertWallClock(wallClockMs) {
    return wallClockMsToSamplePoint(wallClockMs, {
      sampleRate: this.sampleRate,
      speed: this.speed,
    });
  }
}

export default SampleClock;
