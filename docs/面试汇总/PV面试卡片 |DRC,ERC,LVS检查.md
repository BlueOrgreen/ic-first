# PV面试卡片 |DRC,ERC,LVS检查

DRC的流程：

1）PR dataout 输出的GDS

2）做好standard cell，memory gds merge

3）设置DRC option和开关

4）run DRC 

5) Calibre RVE查看DRC结果 

LVS检查流程：

1）PR dataout输出门级netlist 

2) 做v2lvs把设计的门级netlist变成spice netlist 

3）修改LVS rule file中的各种电源地名字，并按照各条power net的电压进行填写 

4） enable ERC check开关 5）准备好Hcell 

6）run LVS （LVS会先跑出ERC结果） 

ERC常见问题： 

1）Gate Floating （input floating） 

2) Nwell Floating 

3）Psub Floating 

4）Nwell和Psub电位接错

每个阶段请至少准备1-2个经典案例！无论社招还是校招，都是必问的topic。