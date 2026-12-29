# 冷场应对指北 · TIGHT 2.5!

> 五分钟的怨气，两分半释放。
>
> Five minutes of frustration. Two and a half minutes to let it go.

**[在线试玩 / Play the game](https://cold-stage-guide-final.unaqian5566.chatgpt.site/)** · **[项目介绍 / About](https://cold-stage-guide-final.unaqian5566.chatgpt.site/about)**

![原创小剧场与黏土观众模型预览](web/assets/theater-first-person.png)

## About / 创作初衷

A browser-based, absurd first-person comedy game inspired by the experience of bombing at a stand-up open mic. Explore a miniature theater, unleash cartoon chaos, and discover that not everyone in the room is necessarily laughing at the same things. The project combines original clay-inspired 3D characters and a theater modeled in Blender with Three.js, interactive physics, and a playful comedic timing system.

《冷场应对指北》从脱口秀演员的冷场处境出发，将舞台上的尴尬和懊恼变成虚拟剧场里的荒诞解压体验。冷场并不意味着你不好笑，也不意味着你不适合讲脱口秀。发泄完，还是可以再上台讲一轮。

## 游戏特色

- 第一人称横屏体验，正式演出 150 秒。
- 原创黏土定格质感的角色与剧场；5 排 × 7 座、两侧及后场留白。
- 麦克风快速挥击、麦架范围横扫、椅子物理、夸张灵魂特效。
- 同行纸团追逐、场务随机时机反击、真心笑观众对话、隐藏结局。
- 脱口秀术语学习手册与可保存的演出小票。
- 原创古典风配乐与喜剧式音效。

## 操作

| 操作 | 手机横屏 | 电脑 |
|---|---|---|
| 移动 | 左下摇杆 | WASD / 方向键 |
| 转头 | 拖动画面 | 鼠标拖动 |
| 攻击 | 怼！ | 空格 |
| 闪避 | 闪避 | Shift |
| 对话 | 对话 | E |
| 切换武器 | 换武器 | Q |
| 暂停 | 暂停 | Esc |

## 本地运行

仓库包含已打包的可运行网页。使用支持 WebGL 2 的现代浏览器，并通过 HTTP 服务访问（不要直接双击 index.html）。

```bash
python3 -m http.server 8080 --directory web
```

打开 http://localhost:8080/ 。如需修改游戏代码并重新打包，使用 Node.js 18+ 和 npm：

```bash
npm ci
npm run build
npm test
```

可选离线单页（输出较大）：

```bash
python3 tools/build-offline.py offline.html
```

## 工程布局

```text
src/      游戏规则、Three.js 渲染、输入、动画、术语与收据
web/      可运行的静态网站（HTML/CSS、打包 JS、GLB、音频）
tests/    核心规则、相机动画、视口、模型结构回归测试
tools/    离线打包、原创乌鸦音效生成
docs/     迭代记录与开发说明
```

## 技术与验证

Blender · Three.js · JavaScript ES Modules · esbuild · Web Audio · Canvas · AI-assisted development.

当前版本 V2.7 公开试玩。核心规则、多人命中、计时、相机与模型场景树测试通过；WebGL 2 不可用时提供明确标注的兼容测试视图。不同手机的最终 3D 渲染、多指触控、声音与相册保存仍需实机覆盖。仓库包含运行所用的 GLB 模型，不包含历史 Blender 工作文件或不同迭代的完整压缩包。

游戏仅包含夸张、虚构的喜剧互动，请勿在现实中模仿。

## 献词

本游戏献给所有冷过场的演员，以及所有还没冷过场、但迟早会冷场的演员。
