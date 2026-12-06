/**
 * 题目指定的三条字幕。
 *
 * 数组顺序就是登记顺序：甲、乙、丙。
 * 丙虽然与乙同在采样点 40 开始，但丙比乙晚登记，所以同起点时丙在上。
 */

import { SubtitleTrack } from './subtitle-track.js';

export const PRESET_CUES = Object.freeze([
  Object.freeze({
    id: 'jia',
    text: '甲',
    start: 0,
    end: 100,
  }),
  Object.freeze({
    id: 'yi',
    text: '乙',
    start: 40,
    end: 120,
  }),
  Object.freeze({
    id: 'bing',
    text: '丙',
    start: 40,
    end: 80,
  }),
]);

export function createPresetSubtitleTrack() {
  return new SubtitleTrack(PRESET_CUES);
}
