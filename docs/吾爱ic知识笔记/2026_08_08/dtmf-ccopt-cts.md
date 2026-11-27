# `dtmf.ccopt`：引导工具做 CTS

> 日期：2026-08-09  
> 来源：学习问答整理

---

## 问题 / 说法

Innovus `work` 目录下的 `dtmf.ccopt` 文件，里面内容是引导工具做 CTS 的。

---

## 解答

**对。** `work` 下的 **`dtmf.ccopt`** 是给 **CCOpt / CTS** 用的配置脚本，用来约定时钟树怎么建（用哪些 cell、sink 怎么认、目标属性等）。它本身一般不单独跑完整个 CTS。

### 角色分工

| 角色 | 说明 |
|------|------|
| **`dtmf.ccopt`** | 写约束/属性：可用哪些 `CLKBUF`/`CLKINV`、`sink_type`、目标等 |
| **`source dtmf.ccopt`** | 把这些设置读进当前 Innovus 会话 |
| **`ccopt_design`**（前面常还有 `create_ccopt_clock_tree_spec`） | **真正执行** CTS / CCOpt |

### 文件里常见内容

- `set_ccopt_property buffer_cells {…}`
- `set_ccopt_property inverter_cells {…}`
- sink 相关（如 memory `CLK` 的 `sink_type stop`）
- 其它 CCOpt 模式 / 目标设置

### 典型流程

```
编辑 dtmf.ccopt（如 gvim dtmf.ccopt）
        ↓
source dtmf.ccopt          ← 加载引导配置
        ↓
create_ccopt_clock_tree_spec   （可选但常见）
        ↓
ccopt_design               ← 真正做 CTS
```

### 一句话

> **`dtmf.ccopt` = CTS/CCOpt 的引导配置；`source` 读入后，靠 `ccopt_design` 真正建时钟树。**

---

## 相关笔记

- [Course：CCOpt / `dtmf.ccopt` / `set_ccopt_property`](./course.md)
