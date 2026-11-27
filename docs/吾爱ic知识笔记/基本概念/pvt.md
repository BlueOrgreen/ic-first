## PVT

> 一句话：PVT 就是「芯片在什么工艺偏差、电压、温度下跑」后端用多组 PVT corner 覆盖最坏情况，保证全温压、全工艺都能过 timing 和功耗。

PVT 角指的是 STA 在上面条件下执行。最常见的 PVT 角有:

- WCS（慢工艺、低电压、高温）
- BCF （快工艺、高低压、低温）
- Typical (典型工艺、标准电压、标准温度)
- WCL (低温下的最差情况: 慢工艺、低电压、低温)

## PR Flow 中加入 Typical Corner 的意义是什么

产品工作的环境就在 25度

## 如果要 频率降低 100ps

方案一: sdc 中时钟周期设置 多100ps

方案二: uncertainty（对clock是不利的）  设置少 100ps 