# 参考成品运行说明：雾港灯塔与纸飞机

零外部依赖、纯原生 HTML5 + CSS + SVG + ES5/JavaScript，无需构建与联网。

## 一键启动
```bash
cd 02_reference_solution
python -m http.server 8080
```
浏览器打开 `http://127.0.0.1:8080/index.html`（推荐 Chrome / Edge / Chromium）。

## 交互清单
- 播放/暂停、重播、0–24s 时间轴拖动、0.5x / 1x / 2x 倍速。
- 四幕分镜按钮一键跳转（起风折纸 / 穿云越鲸 / 雾中灯塔 / 星夜归航）。
- 三套色板（晨雾蓝调 / 暮色珊瑚 / 星夜靛青）切换天空、星空与光束强度。
- 海风强度 1–10 级、线条抖动（实时改变 `feDisplacementMap` scale）、尾迹开关、光束开关。
- 点击灯塔圆顶可直接开关光束；鼠标在画布横向移动可模拟阵风。
