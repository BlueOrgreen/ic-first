
## SDC

Synopsys公司提出的一种约束文件格式，主要用于指定 desgin 的Timing 关系， 约束Power消耗和Area大小


## Cell 和 Size

**size**: PR 摆放阶段的最小布局单元，放在 tech lef 文件中， 它会定义宽高

**cell**: 标准单元库里设计好的版图， 包含: 逻辑功能（inv、nand、mux）、物理版图（晶体管、vdd/vss rail）

**standard cell** foundry 提供的 library cell(包括有buf， inv、nand)


## Lef
![LEF 文件：Technology 层/via 定义与 Macro（NAND_1）Pin、SIZE、SYMMETRY 示意](./assets/lef-library-exchange-format-slide.png)

Lef 定义了 cell 的大小、形状、Pin在哪、cell brokage在哪

## GDS
![Layout vs Abstract View：标准单元 NAND_1 的 Abstract View（Milkyway FRAM）与 Layout View（Milkyway CEL）对比](./assets/layout-vs-abstract-view-slide.png)

在 pr阶段会用到lef, 在merge的时候会用到gds，gds是design的全貌


