# 齐博士读《水浒传》播客网站

一个纯静态的 GitHub Pages 站点，用来存放《水浒传》讲书音频、文字稿和后续课程。

## 目录结构

```text
shuihu-podcast/
├── index.html              首页：课程目录 / 课程说明 / 阅读进度
├── lessons/
│   ├── lesson-01.html      第 1 课文字稿（含播放器）
│   ├── lesson-02.html      第 2 课文字稿（含播放器）
│   ├── lesson-03.html      第 3 课文字稿（含播放器）
│   ├── lesson-04.html      第 4 课文字稿（含播放器）
│   ├── lesson-05.html      第 5 课文字稿（含播放器）
│   ├── lesson-06.html      第 6 课文字稿（含播放器）
│   ├── lesson-07.html      第 7 课文字稿（含播放器）
│   ├── lesson-08.html      第 8 课文字稿（含播放器）
│   └── lesson-09.html      第 9 课文字稿（含播放器）
├── assets/
│   ├── style.css           全站样式（宋韵书卷风格，深墨 + 宣纸 + 朱印）
│   ├── app.js              自建播放器、顶栏吸顶、阅读进度
│   ├── favicon.svg         站点图标
│   └── audio/
│       ├── lesson-01.mp3   第 1 课音频（2.5 MB，5 分 25 秒）
│       ├── lesson-02.mp3   第 2 课音频（6.8 MB，14 分 48 秒）
│       ├── lesson-03.mp3   第 3 课音频（7.0 MB，15 分 15 秒）
│       ├── lesson-04.mp3   第 4 课音频（8.8 MB，19 分 08 秒）
│       ├── lesson-05.mp3   第 5 课音频（6.9 MB，15 分 03 秒）
│       ├── lesson-06.mp3   第 6 课音频（5.7 MB，12 分 22 秒）
│       ├── lesson-07.mp3   第 7 课音频（9.4 MB，20 分 28 秒）
│       ├── lesson-08.mp3   第 8 课音频（6.4 MB，13 分 57 秒）
│       └── lesson-09.mp3   第 9 课音频（8.9 MB，19 分 24 秒）
└── README.md
```

## 本地预览

在项目根目录运行：

```bash
python3 -m http.server 8000
```

然后打开 `http://localhost:8000`。直接双击 `index.html` 也能看，但用本地服务器更接近线上效果。

## 上传到 GitHub Pages

1. 在 GitHub 新建一个公开仓库，例如 `shuihu-podcast`。
2. 把本文件夹里的全部文件上传到仓库根目录（`index.html` 要在最外层）。
3. 进入仓库 **Settings → Pages**。
4. **Source** 选 `Deploy from a branch`。
5. **Branch** 选 `main`，目录选 `/ (root)`，点 **Save**。
6. 等一两分钟，访问：

```text
https://你的用户名.github.io/shuihu-podcast/
```

## 音频规范

第 1 课音频是 64 kbps 单声道 MP3，5 分 25 秒，约 2.5 MB；第 2 课 14 分 48 秒，约 6.8 MB；第 3 课 15 分 15 秒，约 7.0 MB；第 4 课 19 分 08 秒，约 8.8 MB（分五段合成）；第 5 课 15 分 03 秒，约 6.9 MB（分五段合成）；第 6 课 12 分 22 秒，约 5.7 MB（分四段合成）；第 7 课 20 分 28 秒，约 9.4 MB（分六段合成）；第 8 课 13 分 57 秒，约 6.4 MB（分六段合成）；第 9 课 19 分 24 秒，约 8.9 MB（分七段合成）。原始 WAV 动辄几十上百 MB，不适合放进仓库。

新增课程时，先把 WAV 转成 MP3：

```bash
# 单段
ffmpeg -i lesson-03.wav -codec:a libmp3lame -b:a 64k -ac 1 -ar 44100 lesson-03.mp3
```

如果文稿较长、一次合成被截断，可以分两三段生成，再按下面的方式合并（第二课就是这么做的）：

```bash
# 1) 各段先统一响度到 -16 LUFS（两遍 loudnorm），避免段与段之间音量忽大忽小
# 2) 段间插入 0.45 秒静音，用 concat 拼接
ffmpeg -f lavfi -t 0.45 -i anullsrc=r=44100:cl=stereo -c:a pcm_s16le gap.wav
printf "file '%s'\n" a.wav gap.wav b.wav gap.wav c.wav > list.txt
ffmpeg -f concat -safe 0 -i list.txt -c:a pcm_s16le full.wav
ffmpeg -i full.wav -codec:a libmp3lame -b:a 64k -ac 1 -ar 44100 lesson-03.mp3
```

再放到 `assets/audio/lesson-03.mp3`。

## 新增一课

1. 复制 `lessons/lesson-01.html`，改名为 `lesson-02.html`。
2. 改页面标题、`kicker`、正文、`data-src`（音频路径）和返回链接。
3. 音频放到 `assets/audio/lesson-02.mp3`。
4. 在 `index.html` 的 `.ep-list` 里复制一张课程卡片，改编号、标题、简介、`data-src` 和时长。
5. 更新首页“阅读进度”里的百分比和文案。

## 播放器说明

- 播放器由 `assets/app.js` 生成，页面里只需要一个带 `data-src` 和 `data-duration`（秒）的 `.player` 容器。
- 支持点击播放/暂停、点击或拖动进度条、键盘左右键（±5 秒，Shift ±30 秒）。
- 同一页面有多个播放器时，播放新的会自动暂停上一个。

## 素材说明

当前站点没有使用任何外部图片，所有视觉都是 CSS 与极小的内嵌 SVG 完成的，加载快、不依赖图床、链接也不会过期。
