# gVim：复制字符串到系统剪贴板

> 日期：2026-09-09  
> 来源：学习问答整理

---

## 问题

在 gVim 里怎么复制某些字符串到外面？按了 `Ctrl+Shift+C` 没法复制出去。

---

## 一句话

> `Ctrl+Shift+C` 是**终端**快捷键，不是 gVim 默认复制。要用寄存器 **`"+y` / `"*y`**，或开启 `clipboard=unnamedplus`。

---

## 推荐操作（复制到系统剪贴板）

1. 光标移到要复制的开头（例如 timing 报告里的 pin 路径）
2. 进入可视选中：
   - **`v`**：按字符选
   - **`V`**：整行
   - **`Ctrl+v`**：块选
3. 再按：

```text
"+y
```

或：

```text
"*y
```

4. 到别处粘贴：`Cmd+V`（Mac）/ `Ctrl+V`（Windows/Linux）

只拷当前行到剪贴板：

```text
"+yy
```

| 寄存器 | 常见对应 |
|--------|----------|
| `"+` | 系统剪贴板（Clipboard） |
| `"*` | 主选择区（Linux 中键粘贴；Mac 上常和 `+` 类似） |

GUI 菜单也可：**Edit → Copy**（先选中文字）。

---

## 长期省事：默认进剪贴板

在 `~/.gvimrc` 或 `~/.vimrc`：

```vim
set clipboard=unnamed,unnamedplus
```

之后普通 `y` / 可视选中后 `y`，就会进系统剪贴板。

---

## 若 `"+y` 仍复制不出去

在 gVim 里执行：

```vim
:echo has('clipboard')
```

| 返回值 | 含义 |
|--------|------|
| `1` | 支持 clipboard，再试 `"+y` |
| `0` | 当前 Vim **没编进 clipboard** → 用菜单 Copy，或换 MacVim / 带 `+clipboard` 的包 |

确认用的是 **gVim / MacVim 窗口**，不是纯终端里没剪贴板的 `vim`。

---

## 别用

| 按键 | 说明 |
|------|------|
| `Ctrl+Shift+C` | 终端复制快捷键，**gVim 里一般无效** |

---

## 相关笔记

- [从文末向上搜索关键字](./search-backward-from-end.md)
