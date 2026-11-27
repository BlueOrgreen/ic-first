# 08 - 学习资源与求职建议

[← 面试题](./07-interview-questions.md) | [返回索引](./README.md)

---

## 1. 书籍

| 书名 | 适合阶段 | 说明 |
|------|----------|------|
| 《数字设计和计算机体系结构》Harris | 入门 | RTL + 体系结构，最佳第一本 |
| 《CMOS VLSI Design》Weste | 进阶 | 电路与物理，经典教材 |
| 《Static Timing Analysis for Nanometer Designs》 | 专项 | STA 深入 |
| 《Reconciliation of the OpenROAD》 | 实操 | 开源后端 flow 原理 |

---

## 2. 在线练习

| 平台 | 链接 | 说明 |
|------|------|------|
| HDLBits | https://hdlbits.01xz.net | Verilog 在线练习，必做 |
| ChipVerify | https://chipverify.com | SV/UVM/STA 教程 |
| Nand2Tetris | https://www.nand2tetris.org | 从门电路到 CPU（可选） |

---

## 3. 开源项目

| 项目 | 链接 | 用途 |
|------|------|------|
| OpenROAD | https://github.com/The-OpenROAD-Project/OpenROAD | 开源后端引擎 |
| OpenLane | https://github.com/The-OpenROAD-Project/OpenLane | RTL → GDS flow |
| SkyWater PDK | https://github.com/google/skywater-pdk | 130nm 开源工艺 |
| Yosys | https://github.com/YosysHQ/yosys | 开源综合 |
| PicoRV32 | https://github.com/YosysHQ/picorv32 | 读 RTL 练手 |

---

## 4. 视频与社区

| 渠道 | 说明 |
|------|------|
| B 站 | 搜「数字 IC」「后端设计」「OpenLane」 |
| 知乎 | IC 转行、后端 flow 经验帖 |
| EETOP | 行业论坛，偏资深 |
| SemiWiki | 英文半导体资讯 |

---

## 5. 工具清单

### 免费可本地安装

```bash
brew install icarus-verilog gtkwave yosys
brew install --cask klayout
# Docker Desktop → OpenLane
```

### 商业工具（公司内使用）

- Synopsys：DC、ICC2、PrimeTime
- Cadence：Genus、Innovus、Tempus
- Mentor/Siemens：Calibre

转行阶段**不必须**会商业工具，有 OpenLane 项目即可证明学习能力。

---

## 6. 岗位与关键词

投递时关注：

| 关键词 | 方向 |
|--------|------|
| Digital Backend | 数字后端（通用） |
| Physical Design / PD | 物理设计 |
| APR Engineer | 自动布局布线 |
| STA Engineer | 静态时序分析 |
| CAD / Methodology | EDA 流程开发（和软件背景近） |

---

## 7. 转行路径对比

| 路径 | 优点 | 缺点 | 适合谁 |
|------|------|------|--------|
| 自学 + 社招 | 时间灵活 | 门槛高，岗位少 | 有毅力 + 能做出项目 |
| 读 EE/IC 硕士 | 最主流、校招友好 | 2–3 年成本 | 愿意全职读书 |
| 先 Verification 再转 | 入门相对容易 | 路径长 | 想先进入行业 |
| CAD/Flow 工程师 | 发挥软件优势 | 不是纯 PD | 软件背景强者 |

---

## 8. 简历项目建议

至少准备 2 个能讲 15 分钟的项目：

### 项目 A：RTL 小项目（counter + FIFO）

- 亮点：testbench、波形、边界 case
- 可附 GitHub 链接

### 项目 B：OpenLane Flow

- 亮点：RTL → GDS 全流程、PPA 数据、问题排查记录
- 附：GDS 截图、STA summary、学习笔记

### 简历一句话示例

> 使用 OpenLane 完成 spm 设计从 RTL 到 GDS 的完整后端 flow，目标频率 100MHz，WNS 满足时序，DRC clean；独立完成同步 FIFO 的 RTL 设计与仿真验证。

---

## 9. 面试准备 Checklist

- [ ] 能画 RTL → GDS 流程图
- [ ] 能讲清 setup/hold
- [ ] 能解释 .lib / .lef / .def / .sdc
- [ ] 有 1 个 RTL 项目 + 1 个 OpenLane 项目
- [ ] 准备好「为什么转行」的回答
- [ ] 了解目标公司使用的工艺节点和工具链

---

## 10. 国内行业现实（2025–2026）

- 后端岗位数量少于前端和验证，但资深工程师仍有需求
- 硕士学历是多数大厂硬门槛，但中小公司 / 外包对项目经验更开放
- 开源 flow 项目在转行简历中越来越被认可
- 先进工艺（7nm 及以下）经验含金量高，但入门从 130nm 开源开始即可

---

## 11. 下一步进阶方向

完成 12 周入门后，可选：

1. **STA 专项**：深入 OCV、SI、CRPR
2. **低功耗**：UPF、power gating、multi-Vt
3. **先进工艺**：学习 FinFET 基本约束差异
4. **投实习 / 读研**：根据职业规划选择
