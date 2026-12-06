# line-cue

把成片字幕压到采样点上的最小实现。时钟和字幕裁决分成两个目录：

- `clock/`：只负责“墙钟毫秒 × 采样率换算 × 倍速”得到采样点，并处理播放、暂停、seek。
- `subtitles/`：只负责字幕区间覆盖和登记顺序；不读取墙钟、定时器或倍速。
- `index.js`：组合两者的 `LineCue` 门面与题目指定的甲、乙、丙预设。
- `test/line-cue.test.js`：覆盖题目中的全部边界和状态序列。
- `scripts/verify.js`：按题目叙述逐项断言并打印结果。

## 规则

采样率为 `1000`，因此在本题数值下：

```text
采样点 = 墙钟毫秒 × 倍速
```

例如倍速为 `2` 时，墙钟 `25ms` 对应采样点 `50`。

每条字幕使用左闭右开区间 `[start, end)`：

- `start <= samplePoint` 时字幕开始覆盖；
- `samplePoint === end` 时该字幕让出游标；
- 同一采样点有多个活动字幕时，登记顺序靠后的字幕盖住登记顺序靠前的字幕；
- 没有活动字幕时，游标文字为空字符串 `''`。

题目字幕按以下顺序登记：

| 顺序 | 游标文字 | 起始采样点 | 结束采样点 |
|---:|---|---:|---:|
| 1 | 甲 | 0 | 100 |
| 2 | 乙 | 40 | 120 |
| 3 | 丙 | 40 | 80 |

## 运行验收

```bash
npm test
npm run verify
```

`npm run verify` 会验证题目给出的全部结果，包括：

- `20 → 甲`
- `50 → 丙`
- `90 → 乙`
- `110 → 乙`
- `120 → ''`
- 倍速 `2` 下 `25ms → 50 → 丙`、`10ms → 20 → 甲`
- 暂停在 `50` 后，墙钟前进 `40ms` 仍为 `丙`
- 恢复并把倍速放回 `1`，墙钟再走 `30ms` 后到达 `80 → 乙`
- 从 `50` 拨回 `20 → 甲`
- 成片结尾 `finish()` 后游标为 `''`

## 代码用法

```js
import { createPresetLineCue } from './index.js';

const player = createPresetLineCue();

player.seek(20);
console.log(player.cursor); // 甲

player.seek(50);
console.log(player.cursor); // 丙

player.pause();
player.advance(40); // 暂停期间采样点仍为 50
console.log(player.samplePoint, player.cursor); // 50 丙

player.resume();
player.setSpeed(1);
player.advance(30); // 50 + 30 = 80
console.log(player.samplePoint, player.cursor); // 80 乙

player.seek(120);
console.log(JSON.stringify(player.cursor)); // ""
```

也可以分开使用两个目录中的模块：

```js
import { SampleClock } from './clock/sample-clock.js';
import { SubtitleTrack } from './subtitles/subtitle-track.js';
import { PRESET_CUES } from './subtitles/preset-cues.js';

const clock = new SampleClock({ sampleRate: 1000, speed: 1 });
const track = new SubtitleTrack(PRESET_CUES);

clock.advance(50);
console.log(clock.samplePoint);          // 50
console.log(track.cursorAt(clock.samplePoint)); // 丙
```

项目只使用 Node.js 内置模块，没有第三方依赖，要求 Node.js 20 或更高版本。
