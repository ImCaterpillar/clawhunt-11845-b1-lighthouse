# ClawHunt #11845 · B1 Visual Coding SVG 与动画 · 手绘插画动画（专家 #02834）

本仓库为「雾港灯塔与纸飞机」手绘插画动画完整评测题包，四部分齐全，单题专属原创。

## 目录结构（对应验收标准 1–5）
1. **`01_task_and_materials/`**：`brief.md`（含两轮需求演进）、`materials/storyboard_spec.json`、`materials/reference_sketch.svg`。
2. **`02_reference_solution/`**：可离线直接运行的完整参考成品（`index.html`、`styles.css`、`app.js`），附 `README.md` 一键启动说明。
3. **`03_acceptance_rubric/`**：`rubric.json`（**24 条**严格「是/否」判据，覆盖视觉 V01–V08、功能 F01–F10、定量 Q01–Q06）与 `score_rubric.py` 自动评分脚本。
4. **`04_source_and_license/`**：`PROVENANCE_AND_LICENSE.md`（全原创声明、MIT License、明确授权用于 AI 模型训练/评测并允许改写加工）。
5. **唯一场景标识**：根目录 `scenario_identity.json`（problem_id `#02834`，场景「手绘插画动画」，专属主题「雾港灯塔与纸飞机」）与 `verify_uniqueness.py` 一致性校验脚本。

## 一键复验（无需 Docker）
```bash
python verify_uniqueness.py
python -X utf8 03_acceptance_rubric/score_rubric.py
```
脚本自动在本机随机空闲端口启动本地 HTTP server，用 Python Playwright + Chromium 在 **1280×800** 分辨率下进行真实点击、滑块、色板切换与动画周期测量：
- 实测结果：**24/24 全部 True**，`console` 错误 **0**、`pageerror` **0**，SVG 节点 223 个，飞行路径长 1700.84px。
- 本次真实生成的证据保存在 `evidence/`：`01_home_dawn.png`、`02_dusk_palette.png`、`03_night_beam.png`、`04_interactive_highwind.png`、`05_live_timeline.png` 与 `clean_verify.log`、`rubric_results.json`。
