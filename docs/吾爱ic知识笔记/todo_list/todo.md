
## 钉钉文档

1. pso cell插入教程
（视频：2026-08-19）
用位于 /home_new/top_data/scripts/02_pso_new.tcl 带power switch的做一套 powerplan

![powerplan 布局视图（Innovus GUI 截图）](./images/powerplan-gui-layout-view.png)


2. 补充 lvt库的 设计 

在 /home_new/top_data/a7_innovus_flow_new/innovus_lvt 

可以打开 scripts 里面的 cortexa7core.globals 、 cortexa7core.view 文件 会发现补充了 lvt 库

![cortexa7core 补充 lvt 库（globals / view 文件截图）](./images/cortexa7core-lvt-libs.png)



3. 在placement 插入 io port 

面试：有没有写过脚本？

有写过（/home_new/top_data/scripts/insert_port_buffer.tcl）

另外： gvim /home_new/top_data/scripts/check_input_floating.tcl （检查floating的脚本）


4. 检查 timg 路径上有多少 buf/inv

![timing 路径高亮与逻辑级数检查（Innovus 终端截图）](./images/timing-highlight-logic-depth.jpg) 

```
report_timing -from u_cortexa7noram/u_ca7biu/u_write_arbiter/wbuf_slot_bls_reg_3_6/Q \
    -to u_cortexa7noram/u_ca7biu/u_write_arbiter/wbuf_drain_256bit_reg/D -machine_readable > 072


load_timing_debug_report 0728


highlight_timing_report -path 1


source /home_new/top_data/scripts/report_logic_depth.tcl


report_logic_depth [report_timing -from <launch_ff>/Q -to <capture_ff>/D -collection]
```

![report_logic_depth 实际路径（Innovus 终端截图）](./images/report-logic-depth-wbuf.jpg)

```
innovus 47> report_logic_depth [report_timing -from u_cortexa7noram/u_ca7biu/u_write_arbiter/wbuf_slot_bls_reg_3__6_/Q -to u_cortexa7noram/u_ca7biu/u_write_arbiter/wbuf_drain_256bit_reg/D -collection ]
22 4
```

5. 在place后会检查 floating

![place 后检查 input floating（Innovus 终端截图）](./images/check-input-floating.png)

看这个脚本：

```tcl
innovus 07> source /home_new/top_data/scripts/check_input_floating.tcl
innovus 08>
innovus 68> tproc_check_input_floating input_floating.rpt
0000 pins
innovus 69>
```

（`innovus NN>` = 会话第 N 条命令。）

| 步骤 | 作用 |
|------|------|
| `source /home_new/top_data/scripts/check_input_floating.tcl` | 载入项目检查脚本（里面定义了 proc），就是第 3 条里 `gvim` 看的那个 |
| `tproc_check_input_floating input_floating.rpt` | 跑检查：找**悬空（floating）的 input pin**，结果写进 `input_floating.rpt` |
| `0000 pins` | 终端打印的统计：**0 个 floating input pin** → place 后这项检查干净 |

（OCR 注意：路径是 `top_data`，与项目其他脚本路径一致；`pins` 前数字多轮放大识别为 4 个 0。）


6. 08.22 视频

做cts 脚本文件地址


![alt text](./image.png)

长tree一般用lvt（可以用lvt和rvt分别长tree来区分差异）

![alt text](./image-1.png)


7. cts 高亮 tree 路径的 script


/data/scripts/innovus_clock_debug_scripts/...



7. 做长 cts 树中的 common clock path

脚本文件地址： /home_new/top_data/scripts/common_clock.tcl



8. 查看负载的脚本

```tcl
source innv_alias.tcl
load CTS_ccl_a_inv_01678/ZN
```


9. 打 text 的脚本

```tcl
source /home_new/top_data_scripts/create_text.tcl
gvim create_text_cortexa7core.tcl
```

生成给 calibre 用的脚本

在做 calibre drv 之前要做一下 online verify（veirfy drc、verify connectivity、verify pgshort）

10. powerplan 阶段drc问题

Powerplan / Calibre DRC 排查与修复，建议在钉钉阅读下列文章：

1. **Innovus Powerplan DRC 问题及其修复教程**
2. **Calibre DRC 全面解析及修复方法**
3. **A7 修复 DRC 方法介绍**
4. **怎么在pr工具中打开calibre**


11. input_floating

/home_new/top_data/scripts/check_input_floating.tcl


12. calibre

`09 chipfinish ` 的脚本中 `setStreamOutMode -virtualConnection false` 设置为false


删除四周的 PGPIn 为了用自己的脚本打text
deletePGPin -layer M7 -net VDD
deletePGPin -layer M7 -net VSS


cp source /home_new/top_data_scripts/create_text.tcl  （只给 global 打text， local 不用打）
然后source这个脚本（但是要看你最高层的pg绕线是什么，假如是9，设置139）
然后会生成一个create_text_cortexa7core.tcl，把这个文件 cp 到 calibredrv merge文件目录下，这样就可以执行下面的 Makefile 文件

然后进行make merge了

![Calibre：calibredrv 跑 merge / create_text](./images/calibre-calibredrv-merge-text.png)

```
merge:
calibredrv merge.tcl | tee merge.log

text:
calibredrv create_text_cortexa7core.tcl | tee merge_text.log
```

（与第 9 条打 text、以及 [Calibre merge.tcl / filemerge](../calibre/merge-tcl-filemerge.md) 相关。）

13. chipfinish 导出（Innovus 脚本截图）

![ChipFinish：filler → DEF / netlist / GDS 导出](./images/chipfinish-innovus-export-script.png)

把 `setStreamOutMode -virtualConnection false` 设置为false

（给 Calibre 用的 `.gds2` / `_lvs.vg`；合并见第 12 条。完整解析：[ChipFinish 命令实录](../chipFinish/chipfinish-commands.md)。）
脚本


15. 钉钉文档-阅读

钉钉文档： TSMC 28nm Timing Signoff标准

吃不能              

Hold Violation位置转移大法

Calibre DRC全面解析及修复方法


16. merge.ctl 加入 lvt 的单元

lvt地址： 

```
ls /mnt/pdk/TSMCHOME/digital/Back_End/gds/tcbn28hpcplusbwp40p140lvt_110a/tcbn28hpcplusbwp40p140lvt.gds
```

merge.tcl 地址:  calibre/merge/merge.tcl

![merge.tcl：layout filemerge](./images/merge-tcl-calibre-filemerge.png)

```tcl
layout filemerge \
  -in ../../innovus/data/cortexa7core.gds2 \
  -in /data/lib/gds/tcbn28hpcplusbwp40p140.gds \
  -in /mnt/pdk/TSMCHOME/digital/Back_End/gds/tcbn28hpcplusbwp40p140cg_150a/tcbn28hpcplusbwp40p140cg.gds \
  -in /data/lib/gds/tem5n28hpcplvta1024x32m4swso_110a.gds \
  -in /data/lib/gds/tem5n28hpcplvta128x20m4swso_110a.gds \
  -in /data/lib/gds/tem5n28hpcplvta128x30m4swso_110a.gds \
  -in /data/lib/gds/tem5n28hpcplvta192x43m4swso_110a.gds \
  -in /data/lib/gds/tem5n28hpcplvta2048x36m8swso_110a.gds \
  -in /data/lib/gds/tem5n28hpcplvta512x31m4swso_110a.gds \
  -topcell cortexa7core \
  -mode overwrite \
  -out ../../innovus/data/cortexa7core.merge_kwy.gds
```

（待办：在 `-in` 列表中再加入上面的 **lvt** GDS：`…/tcbn28hpcplusbwp40p140lvt.gds`。）

## T12nm powerplan 加上 -noSoftPGConnect 参数

verifyConnectivity -type special -noAntenna -noWeakConnect -noUnroutedNet -error 100000 -warning 50 -net VDD_CORE -noSoftPGConnect


