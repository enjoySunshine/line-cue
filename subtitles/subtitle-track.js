/**
 * 字幕轨。
 *
 * 字幕模块不知道墙钟，也不知道倍速；它只接收时钟算出的采样点，
 * 并按照“左闭右开”的覆盖区间和登记顺序决定游标文字。
 */

function normalizeCue(cue) {
  if (Array.isArray(cue)) {
    const [text, start, end, id] = cue;
    cue = { text, start, end, id };
  }

  if (cue === null || typeof cue !== 'object') {
    throw new TypeError('A subtitle cue must be an object or [text, start, end] tuple');
  }

  const text = cue.text ?? cue.label ?? cue.name ?? '';
  if (typeof text !== 'string') {
    throw new TypeError('Subtitle cue text must be a string');
  }

  const { start, end } = cue;
  if (typeof start !== 'number' || !Number.isFinite(start)) {
    throw new TypeError('Subtitle cue start must be a finite number');
  }
  if (typeof end !== 'number' || !Number.isFinite(end)) {
    throw new TypeError('Subtitle cue end must be a finite number');
  }
  if (end <= start) {
    throw new RangeError('Subtitle cue end must be greater than start');
  }

  return {
    id: cue.id ?? cue.key ?? `${text}:${start}:${end}`,
    text,
    start,
    end,
  };
}

export class SubtitleTrack {
  #cues = [];
  #registrationOrder = 0;

  /**
   * @param {Array<object|Array>} [cues] 按登记顺序传入的字幕
   */
  constructor(cues = []) {
    for (const cue of cues) {
      this.register(cue);
    }
  }

  /**
   * 登记一条字幕。登记顺序就是同屏重叠时的层级：越晚登记越靠上。
   *
   * @param {object|Array|string} cue
   * @param {number} [start] 当第一个参数是文字时使用
   * @param {number} [end] 当第一个参数是文字时使用
   * @returns {Readonly<object>} 已登记的字幕记录
   */
  register(cue, start, end) {
    const normalized = typeof cue === 'string'
      ? normalizeCue({ text: cue, start, end })
      : normalizeCue(cue);

    const registered = Object.freeze({
      ...normalized,
      sequence: this.#registrationOrder,
    });

    this.#registrationOrder += 1;
    this.#cues.push(registered);
    return registered;
  }

  /** `register` 的语义别名。 */
  add(cue, start, end) {
    return this.register(cue, start, end);
  }

  get size() {
    return this.#cues.length;
  }

  /** 按登记顺序返回字幕快照。 */
  get cues() {
    return this.#cues.map((cue) => ({ ...cue }));
  }

  /** 该片所有字幕覆盖到的最大结束采样点；没有字幕时为 0。 */
  get end() {
    return this.#cues.reduce((maxEnd, cue) => Math.max(maxEnd, cue.end), 0);
  }

  /**
   * 返回采样点上最上层的字幕。
   *
   * 区间为 [start, end)：采样点等于 end 时，该字幕已经让出。
   *
   * @param {number} samplePoint
   * @returns {object|null}
   */
  activeCueAt(samplePoint) {
    if (typeof samplePoint !== 'number' || !Number.isFinite(samplePoint)) {
      throw new TypeError('samplePoint must be a finite number');
    }

    let winner = null;

    for (const cue of this.#cues) {
      const isCovering = cue.start <= samplePoint && samplePoint < cue.end;
      if (!isCovering) continue;

      // 后登记的 sequence 更大，因此在重叠区盖住先登记的字幕。
      if (winner === null || cue.sequence > winner.sequence) {
        winner = cue;
      }
    }

    return winner === null ? null : { ...winner };
  }

  /**
   * 游标文字；没有任何字幕覆盖时返回空字符串。
   *
   * @param {number} samplePoint
   * @returns {string}
   */
  cursorAt(samplePoint) {
    return this.activeCueAt(samplePoint)?.text ?? '';
  }

  /** 判断指定采样点是否被某条字幕覆盖。 */
  covers(samplePoint) {
    return this.activeCueAt(samplePoint) !== null;
  }
}

export default SubtitleTrack;
