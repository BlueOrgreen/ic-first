## drc 问题

### enclosure 孔包边问题


### floating 问题

无伤大雅，不影响 lvs

可以通脚本修，但是脚本可能有修不掉的情况

```tcl
editTrim -type float -nets VDD_LOCAL
```

### spacing 问题

**cut spacing 问题**

![cut-spacing.png](./images/cut-spacing.png)

cut spacing：2 个 via之间的间距太小

**pin与pin之间 的spcing问题（metal same mask spacing）**

![pin-spacing](./images/pin-spacing.png)

在 T12nm double patterning 工艺下， 相同color的pin之间间距太小产生的spacing问题（相同mask 之间的间距太小了）



**memory出pin出现routing drc问题**

![memory-pin-drc](./images/memory-pin-drc.png)

解决方式: memory 的pin sharp 拉一条线出来，然后fixed住做ecoRouting，如下图

![memory-pin-drc2](./images/memory-pin-drc2.png
)

T12nm: 引导memory出来的线走在 track上， 否则容易出现 double patterning的drc

T28nm: 不需要一定走track上


### Antenna violation

DanglineWire

pg的 DanglineWire 是假的， signal的 DanglineWire 才是要看的


### metal short

![metal-short-violation.png](./images/metal-short-violation.png)

在T12nm中 TVDD 和 VDD_CORE short， 是假的violation


### min step 的 drc

![min-step.png](./images/min-step.png)

打孔地方不对出现 L 形


### metal end of line spacing

![alt text](image.png)

其实就是2段metal的间距问题，其解决方式就是设置 cellEdgeSpacing


### narrow channel drc

![narrow-channel.png](./images/narrow-channel.png)

窄 channel 是 假的drc，可以加 holo/Blockage


