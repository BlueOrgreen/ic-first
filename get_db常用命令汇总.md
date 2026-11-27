# get\_db常用命令汇总

以下命令为cadence的common ui命令。

*   List all placed, unplaced and fixed instances in the design.
    

   get\_db \[get\_db insts -if {.place\_status == placed}\] .name

   get\_db \[get\_db insts -if {.place\_status == unplaced}\] .name

   get\_db \[get\_db insts -if {.place\_status == fixed}\] .name

    \* 

*   Get the placement status of an instance.
    

        get\_db \[get\_db insts <inst\_name>\] .place\_status

       get\_db inst:<inst\_name> .place\_status

    \* 

*   Find all instances of a certain cell type.
    

 get\_db \[get\_db insts -if {.base\_cell.name == <cell\_name>}\] .name

*   Change the cell symmetry of an instance.
    

set\_db \[get\_db insts <inst\_name>\]  .base\_cell.symmetry xy

*   Get a list of dont\_touch instances in the design.
    

        get\_db insts -if {.is\_dont\_touch}

        get\_db \[get\_db insts -if {.is\_dont\_touch}\] .name

*   Set all instances with a specific pattern in the name to FIXED status.
    

        set\_db \[get\_db insts \*DMA\_INST\*\] .place\_status fixed

*   Set the 'resize only' status on an instance.
    

        set\_db inst:<inst\_name> .dont\_touch size\_ok

    \* 

*   To avoid splitting or merging of a specified multibit flop, during multibit Optimization
    

   set\_db inst:instName .dont\_split\_multibit true

   set\_db inst:instName .dont\_merge\_multibit true

    \* 

*   Query instances matching multiple patterns
    

        get\_db insts \*DMA\_INST\* \*ARB\_INST\*

    \* 

*   Query max\_cap for a list of instances
    

   set inst\_list \[get\_db insts \*NAME\*\]

   foreach inst\_ptr $inst\_list { puts “ $inst\_ptr \[get\_db $inst\_ptr .pins.max\_capacitance\]”}

*   Get the list of Instances that belongs to a clock tree.
    

        get\_db clock\_trees .insts

*   Check if an instance is a part of a clock tree
    

        get\_db inst:<instance\_name> .cts\_node\_type

      From Innovus 18.10 onwards, you can use this command to get the node type of the given instance, and indicates that the instance is a part of a clock tree. The null value (""), implies the instance doesn't belongs to any clock tree. 

*   Get the list of Integrated Clock Gating (ICG) instances in the design.
    

        get\_db \[get\_db insts -if {.is\_integrated\_clock\_gating}\] .name

    \*

*   Query buffers added during CCOpt clustering (buffers added during clustering will have ccd, ccl, cci, and ccf in their name).
    

        get\_db insts -regexp {^.\*CTS.\*\[c\]\[c\]\[ldif\].\*}

*   Print names of all the module in the design       
    

   foreach module\_name \[get\_db modules\] { puts "$module\_name"}

This will not include the top module name. To get the top module name, run the following command:

   get\_db current\_design .name

   OR

   get\_db designs

*   Get the module name of a hierarchical instance
    

   get\_db \[get\_db hinsts asic\_entity/coreinst/ks\_core1/amba\_dsp1/mcore0/ioport0/r\_reg\_pin1\_9\] .module.name

*   Get the verilog module ports
    

   get\_db hinst:<moduleInstName> .hports.base\_name

*   List the metal layers on which the I/O pins of a design resides
    

   get\_db pins .layer.name -u

*   List the pins for a specific metal layer
    

   get\_db pins -if {.layer.name == <layerName>}

    \* 

*   Filter all PG pins with direction bidi of a specific instance
    

   get\_db inst:instName .pg\_pins -if {.pg\_base\_pin.direction == inout}

    \* 

*   List the instTerms taht are ties to a teiHi or teiLo cells
    

get\_db ports -if {.is\_tie\_high == true}

get\_db ports -if {.is\_tie\_low == true}

*    **Obtain top design name**
    

get\_db designs .name  
OR  
get\_db current\_design .name

*   **Obtain floorplan bounding box or the design boundary coordinates**
    

get\_db designs .bbox  
OR  
get\_db current\_design .bbox

Similarly, you can get the boundary coordinates using following command:

get\_db current\_design .boundary

To get the boundary coordinates in box form, use following command:

get\_computed\_shapes \[get\_db current\_design .boundary\] -output rect

*   **Obtain core bounding box coordinates** 
    

get\_db current\_design .core\_bbox

To get each coordinates separately, use following commands:

get\_db current\_design .core\_bbox.ll.x  
get\_db current\_design .core\_bbox.ll.y  
get\_db current\_design .core\_bbox.ur.x  
get\_db current\_design .core\_bbox.ur.y

*   **Obtain top ports of design**
    

get\_db current\_design .ports.name

To get the top ports name of specific pattern (For example: All ports starting with scan), use following command:

get\_db current\_design .ports.name scan\*

*   **To check the status of all the ports**
    

get\_db current\_design .ports.place\_status

To check if any of the port are unplaced, use following command:

get\_db current\_design .ports.place\_status unplaced

```plaintext
get_db current_design .is_clock_synthesized 
get_db current_design .is_core_to_io 
get_db current_design .is_detail_routed 
get_db current_design .is_global_routed 
get_db current_design .is_ilm 
get_db current_design .is_io_placed 
get_db current_design .is_placed 
get_db current_design .is_rc_extracted 
get_db current_design .is_routed
get_db current_design .is_scan_optimized

```

*   **Select all RAMs, hard macros in a design**
    

select\_obj  \[get\_db insts -if {.base\_cell.base\_class == block}\]

**Note**: The Innovus GUI may need to be refreshed to see the selection.

*   **Get information about macro obstruction using get\_db**
    

get\_db \[get\_db insts -if {.base\_cell.base\_class == block}\] .base\_cell.obs\_layer\_shapes.layer.name  
get\_db \[get\_db insts -if {.base\_cell.base\_class == block}\] .base\_cell.obs\_layer\_shapes.shapes.rect

**Note:** The values retrieved are relative to the cell, not the design. You need to use get\_transform\_shapes to convert from cell coordinates to design coordinates.

*   **Report the area of a specified hard macro**
    

get\_db base\_cell:<macro\_cell\_name> .area           
OR  
get\_db inst:<macro\_inst\_name> .base\_cell.area

*   **Reporting the area of each hard macros and total area consumed by all Macros in the design.**
    

Following procedure helps to report the area of each hard macros in the design and total area consumed by all Macros. First source the following procedure, and then run macroTotalArea command. 

proc macroTotalArea {} {   
   set allMacros \[get\_db \[get\_db insts -if {.base\_cell.base\_class == block}\] .name\]   
   set area 0   
   set total\_a 0   
  foreach macro $allMacros {   
     set area \[get\_db inst:$macro .area\]   
     set total\_a \[expr $total\_a + \[get\_db inst:$macro .area\]\]   
     puts " Area of $macro \t = \t $area um2"   
  }   
  puts "TOTAL Macro Area \t = \t $total\_a um2\n"   
} 

For Example : After sourcing the procedure, and running macroTotalArea command, output will be like : 

@innovus > macroTotalArea   
 Area of DTMF\_INST/PLLCLK\_INST = 84000.0 um2   
 Area of DTMF\_INST/RAM\_128x16\_TEST\_INST/RAM\_128x16\_INST = 75295.1349 um2   
 Area of DTMF\_INST/ARB\_INST/ROM\_512x16\_0\_INST = 47055.125425 um2   
 Area of DTMF\_INST/RAM\_256x16\_TEST\_INST/RAM\_256x16\_INST = 87299.0697 um2   
TOTAL Macro Area = 293649.330025 um2

```plaintext
get_db tech_db_units 
get_db tech_mfg_grid

```

```plaintext
get_db sites .name
get_db sites .size

```

To get the width or height of a specific site in the design (For example: width and height or site with name "tsm3site" )

get\_db \[get\_db sites -if {.name == "tsm3site"}\] .size.x  
get\_db \[get\_db sites -if {.name == "tsm3site"}\] .size.y

Following command will give the clock ports in the design:  
get\_db ports -if {.is\_clock\_used\_as\_clock == true}

Or, if you need to get all the non-clock ports of the design, use following command:  
get\_db ports -if {.is\_clock\_used\_as\_clock == false}

```plaintext
get_db pin:pinName .layer.name
get_db pin:pinName .location

```

*   **Query or report the orientation of macros to check whether they are placed in the required orientations**
    

set macros \[get\_db insts -if {.base\_cell.base\_class == block}\]  
foreach inst $macros {  
   puts "\[get\_db $inst .name\] \[get\_db $inst .orient\]"  
}

*   ​**Report latency of all memories in the design**
    

Following script prints the latency of all memories with cell name \*RAM\* and clock pin name \*CLK. You can change \*RAM\* or \*CLK with the cell name, and the clock name of the desired memories, or as per your design.

```plaintext
set mem_pin [get_db [get_db insts .base_cell *RAM*] .base_pins *CLK]
foreach i $mem_pin {
puts "$i [get_property [get_pins $i] actual_latency_late_rise_max]"
}

```

*   **Get the orientation of the first row in the design**
    

           get\_db \[get\_db rows -if ".rect.ll.y <= \[get\_db current\_design .core\_bbox.ll.y\]"\] .orient

set fence\_list \[concat \[get\_db current\_design .groups -if {.constraint\_type == fence}\] \  
  \[get\_db current\_design .boundaries -if {.type == fence}\]\]

set region\_list \[concat \[get\_db current\_design .groups -if {.constraint\_type == region}\] \  
  \[get\_db current\_design .boundaries -if {.type == region}\]\]

set guide\_list \[concat \[get\_db current\_design .groups -if {.constraint\_type == guide}\] \  
  \[get\_db current\_design .boundaries -if {.type == guide}\]\]

set blackbox\_list \[get\_db insts -if {.is\_black\_box == true}\]

*   **Obtain dimensions and instances contained in a guide**
    

foreach guide \[get\_db current\_design .groups -if {.constraint\_type == guide}\] {  
  puts "GUIDE: \[get\_db $guide .name\] \[get\_db $guide .rects\]"  
  foreach member \[get\_db $guide .members\] {  
    puts "  \[get\_db $member .name\]"  
  }  
}

*   **Report the information for IO ports such as direction, layer, and physical location**
    

foreach port \[get\_db ports\] {  
  puts "Pin: \[get\_db $port .name\] (\[get\_db $port .direction\])"  
  foreach pin \[get\_db $port .physical\_pins\] {  
    foreach layer\_shape \[get\_db $pin .layer\_shapes\] {  
      puts "  Layer: \[get\_db $layer\_shape .layer.name\] - Rects: \[get\_db $layer\_shape .shapes.rect\]"  
    }  
  }  
}

*   **Get the polygon shapes of the rectilinear design boundary and core boundary**
    

The rectilinear design boundary can be constructed by combining the output of \[get\_db current\_design .boundary\] into a polygon using get\_computed\_shapes:

set design\_shape \[get\_computed\_shapes -output polygon \[get\_db current\_design .boundary\]\]

*   **List all metal layers and location of routing blockage**
    

get\_db \[get\_db route\_blockages -if {.name == <route\_blockage\_name>}\] .layer.name  
get\_db \[get\_db route\_blockages -if {.name == <route\_blockage\_name>}\] .rects

*   **Convert the placement blockages from hard to soft or partial, or vice versa**
    

foreach hard\_blk \[get\_db place\_blockages -if {.type == hard}\]{  
  set\_db $hard\_blk .type soft  
}

*   Convert soft to hard
    

foreach soft\_blk \[get\_db place\_blockages -if {.type == soft}\] {   
  set\_db $soft\_blk .type hard  
}

*   Convert the hard placement blockage to partial
    

set my\_blockage \[get\_db route\_blockages -if {.name == <blockage\_name>}\]  
set\_db $my\_blockage .type partial  
set\_db $my\_blockage .density 20

*   **Report pin details of all Pin Groups**
    

proc report\_pin\_group\_pins {file\_name} {  
    set fp \[open $file\_name w\]  
    set all\_pin\_grps \[get\_db pin\_groups\]  
    if {\[llength $all\_pin\_grps\] > 0} {  
        foreach pin\_group $all\_pin\_grps {  
            puts $fp "Below are pins from Pin Group \[get\_db $pin\_group .name\]"  
            foreach pin \[get\_db $pin\_group .base\_pins.base\_name\] {  
                puts $fp "$pin"  
            }

        }  
    } else {  
            puts "No Pin Groups Loaded"  
    }  
close $fp  
} **​**

*   **Get box coordinates in polygon shape for rectilinear/rectangular macro:**
    

select\_obj <macro\_name>

Example: select\_obj proc0/cmem0/ddata0/u0/id0

get\_computed\_shapes -output polygon \[ get\_db selected .overlap\_rects\]

Sample Output:

{{55.445 28.945} {42.905 28.945} {42.905 37.905} {15.185 37.905} {15.185 7.665} {55.445 7.665}}

*   **T​****o delete floorplan objects based on area**
    

**​**To return a list of floorplan objects based on area users can use the get\_obj\_in\_area command .

For example the following command returns all instances and routing-blockages on metal6 and metal7 layers in the given search areas:

get\_obj\_in\_area -obj\_type {inst wire} -areas {{0 0 100 100}  {150  100  200  200}}  -layers  {Metal6  Metal7}}

Once a list of objects are returned within an area we can delete them using the delete\_obj command.

For example the following command returns all placement blockages in the given search area and deletes them using delete\_obj:

```plaintext
To check the current status of the design
```
```plaintext
Get database units and manufacturing grid information
```
```plaintext
Get information of all tech sites in the design
```
```plaintext
Get clock ports or the non-clock ports in the design
```
```plaintext
Query top level term pin coordinats and layer name
```
```plaintext
Collect fence, module, guides, and blackboxes
```

##### Convert hard to soft 

delete\_obj \[get\_obj\_in\_area -areas  {0 0 100 100} -obj\_type place\_blockage\]

**Timing Path properties**

*   Report the top worst failing 100 late timing paths with the endpoint and slack values.
    
    \> set path\_list \[report\_timing -collection -max\_paths 100 -late\]  
    \> get\_db $path\_list -if {.slack < 0.0} -foreach { puts "$obj(.slack) : $obj(.capturing\_point)" }  
    _\-1.484 : pin:chip\_top/U\_TIMER/r1200\_reg\\[12\\]/D_  
    _\-1.420 : pin:chip\_top/U\_TIMER/r1633\_reg\\[12\\]/D_  
    _\-1.395 : pin:chip\_top/U\_TIMER/r1477\_reg\\[12\\]/D_  
    _..._
    
*   Get the worst GBA and worst PBA slacks to a given endpoint.
    

\> set path \[report\_timing -to $_pinName_ -collection -retime path\_slew\_propagation\]  
\> puts "GBA slack: \[get\_db $path .gba\_slack\], PBA slack: \[get\_db $path .slack\]"  
_GBA slack: -1.484, PBA slack: 0.099_

*   ​Report the count of the unique lib cell types of all buffers/inverters in the data path of a timing path.
    

\> set path \[report\_timing -collection -path\_type full\_clock\]  
\> set cell\_list \[get\_db \[get\_db \[get\_db \[get\_db $path .timing\_points\] .pin -if {.obj\_type==pin}\] .inst.base\_cell -if {.is\_buffer==true || .is\_inverter==true}\] .name\]  
_BUF\_X16 BUF\_X16 BUF\_X16 BUF\_X16 BUF\_X16 BUF\_X16 BUF\_X16 BUF\_X16 INV\_X2 INV\_X2 BUF\_X16 BUF\_X16_  
 

\> set count {}  
\> foreach cell $cell\_list { dict incr count $cell }  
\> dict for {cell count} $count { puts "${cell}: $count" }                           
_BUF\_X16: 10_  
_INV\_X2: 2_

*   Find the CPPR value and CPPR branch point of a timing path.
    

\> set path \[report\_timing -collection\]  
\> get\_db $path .cppr\_adjustment  
_1.076_

\> get\_db $path .cppr\_branch\_point.name  
_m\_clk\_\_L19\_I2/ZN_

*   Report the skew between the launch clock and capture clock of a timing path, considering CPPR.
    

\> set path \[report\_timing -collection\]  
\> get\_db $path .skew  
_4.501_

*   Report the list of register sinks of a clock.
    

From the collection of clock network pins, filter out instances of the desired type (such as flops, latches, combinational cells, specific low power cells, and so on).

\> get\_db \[get\_db \[get\_db clocks  \*/refclk -index {view func\_fast\_RCMAX}\] .clock\_network\_pins -if {.obj\_type == pin} \] .inst -if {.is\_flop} -unique  
_{inst:chip\_top/TDSP\_CORE\_INST/DATA\_BUS\_MACH\_INST/data\_out\_reg\\[12\\]}_  
_{inst:chip\_top/TDSP\_CORE\_INST/DATA\_BUS\_MACH\_INST/data\_out\_reg\\[13\\]}_  
_{inst:chip\_top/U\_TIMER/high\_reg\\[0\\]}_  
_{inst:chip\_top/U\_TIMER/high\_reg\\[1\\]}_  
_{inst:chip\_top/U\_TIMER/low\_reg\\[0\\]}_  
_{inst:chip\_top/U\_TIMER/low\_reg\\[1\\]}_

**Notes:**

*   get\_db command supports dual-ported object (DPO) interface which contains both the object pointer and its string format. In duel-ported string format, clock objects are expressed as  clock:<design name>/<view name>/<clock name>. Therefore, to specify the clock, use wildcard or full DPO-styled clock name such as clock:chip\_top/func\_slow\_RCMAX/refclk.
    
*   If wildcarding is used in the clock name, filter the clock for the view with the \-index {view view1} option.
    
*   The clock\_network\_pins property can return objects of either the port or pin type. To get only the instances, limit the scope to pin only.
    
*   Fine tune the instance list return for flops/latches with the Boolean test with the is\_<cell\_type> property.
    
*   More than one pin of an instance can belong to the same clock network. Use the \-unique option to uniquify the final instance list.
    

*   Find the flops receiving no clocks (how to make it view-specific).  
    
    \> get\_db \[get\_db \[all\_registers -flops -clock\_pins \]  -if {.clocks.name==""}\] .name  
    _SPI\_INST/spare\_100/CK_  
    _SPI\_INST/spare\_101/CK_  
    _SPI\_INST/spare\_102/CK_
    
*   Find the number of logic depth (combinational) in a timing path.
    

Logic levels equal the number of cell arcs in the path.

\> set path\_col \[report\_timing -collection\]  
\> set datapath\_logic\_depth \[get\_db $path\_col .num\_cell\_arcs\]  
\> puts “\nData Path logic depth: $datapath\_logic\_depth“  
_Data Path logic depth: 15.0_

*   Report delays in the launch clock path, data path, and capture clock path of the worst timing path.
    

\> set path \[report\_timing -collection -path\_type full\_clock\]  
\> set datapath\_path\_delay      \[get\_db $path .path\_delay\]  
\> set launch\_clock\_path\_delay  \[get\_db $path .launch\_clock\_path.path\_delay\]  
\> set capture\_clock\_path\_delay \[get\_db $path .capture\_clock\_path.path\_delay\]  
\> puts \[format {Launch Path Delay : %f, \  
              Data Path Delay : %f, \  
              Capture Clock Delay : %f} \  
              $launch\_clock\_path\_delay  \  
              $datapath\_path\_delay \  
              $capture\_clock\_path\_delay \]

_Launch Path Delay : 5.876000,  Data Path Delay : 15.510000,  Capture Clock Delay : 1.375000_

**Note**: The \-path\_type full\_clock option is required to get clock path details.

*   Report the cells with the cell delay exceeding a specific value (such as 1ns) in a timing path.  
    
    \> get\_db \[get\_db $path\_col .timing\_points  -if {.delay > 1.0}\] .hierarchical\_name  
    _TDSP\_CORE\_INST/TDSP\_CORE\_GLUE\_INST/p6871A/ZN TDSP\_CORE\_INST/TDSP\_CORE\_GLUE\_INST/p7333D/ZN TDSP\_CORE\_INST/TDSP\_CORE\_GLUE\_INST/p7551A6114/ZN TDSP\_CORE\_INST/TDSP\_CORE\_GLUE\_INST/p8505A6082/ZN_
    
*   Find the SI crosstalk delay in a timing path – split by cell delay and net delay:
    

\> get\_db $path .total\_delta\_delay  
_0.2568_  
\> get\_db $path .total\_cell\_delta\_delay  
_0.2205_  
\> get\_db $path .total\_net\_delta\_delay  
_0.0363_

To find the SI delay on the launch clock path and capture clock path, apply the same properties on the launch clock and capture clock path segments:

\> set attributes \[list total\_delta\_delay total\_net\_delta\_delay total\_cell\_delta\_delay\]              
\> foreach attr ${attributes} {  
   puts "Launch  Clock Path: $attr : \[get\_db $path .launch\_clock\_path.$attr\]"  
   puts "Capture Clock Path: $attr : \[get\_db $path .capture\_clock\_path.$attr\]"  
}

_Launch  Clock Path: total\_delta\_delay : 0.0171_  
_Capture Clock Path: total\_delta\_delay : -0.0113_  
_Launch  Clock Path: total\_net\_delta\_delay : 0.0054_  
_Capture Clock Path: total\_net\_delta\_delay : -0.0008_  
_Launch  Clock Path: total\_cell\_delta\_delay : 0.0117_  
_Capture Clock Path: total\_cell\_delta\_delay : -0.0105_

*   Identify the cell and the net with the worst SI delay in the data path​.
    

First, find the worst SI delay due to crosstalk noise on cells and nets. Then, match these values against the “delta\_delay” property values to obtain the corresponding cell/net name:

\> set worst\_si\_cell\_delay \[get\_db $path .worst\_cell\_delta\_delay\]  
\> set worst\_si\_net\_delay  \[get\_db $path .worst\_net\_delta\_delay\]  
\> get\_db \[get\_db $path .timing\_points -expr {$obj(.delta\_delay) == ${worst\_si\_net\_delay}} \] .pin.net  
_net:chip/u\_top/u\_core/u\_timer/FE\_SCAN\_N649_

\> get\_db \[get\_db $path .timing\_points -expr {$obj(.delta\_delay) == ${worst\_si\_cell\_delay}} \] .pin.cell\_name  
_u\_top/u\_core/u\_timer/hold\_buffer\_N649_

*   Report the Delay Mean and Delay Sigma values of each timing point of a timing path.
    

\> get\_db $path .timing\_points -foreach { puts "Delay: $obj(.pin.name) (pin),$obj(.delay\_mean) (Mean), $obj(.delay\_sigma) (Sigma)" }  
_Delay: u\_top/u\_core/u\_capture/r\_reg\_0\_/CP (pin),0.0 (Mean), 0.0 (Sigma)_  
_Delay: u\_top/u\_core/u\_capture/r\_reg\_0\_/Q (pin),0.1675 (Mean), 0.0073 (Sigma)_  
_Delay: u\_top/u\_core/u\_timer/foo/A (pin),0.0033 (Mean), 0.0 (Sigma)_  
_Delay: : u\_top/u\_core/u\_timer/foo/Z (pin),0.135 (Mean), 0.0058 (Sigma)_  
_..._

**Net properties**

*   Get drivers and receivers (loads) of a net.
    

\> get\_db \[get\_db nets $_netName_\] .drivers.name  
_ARB\_INST/g330/Y_  
\> get\_db \[get\_db nets $netName\] .loads.name  
_ARB\_INST/g267/A ARB\_INST/g260/A ARB\_INST/g277/B1N ARB\_INST/g277/A0_

*   _​​_Report net distribution based on the fanout receiver count divided in ranges.
    

\> llength \[get\_db nets  -if {.num\_loads == 0}\]  
_695_  
\> llength \[get\_db nets  -if {.num\_loads > 10 && .num\_loads <= 50 }\]  
_476_  
\> llength \[get\_db nets  -if {.num\_loads > 50 && .num\_loads <= 100 }\]  
_13_  
\> llength \[get\_db nets  -if {.num\_loads > 0 && .num\_loads <= 10 }\]  
_9717_  
\> llength \[get\_db nets  -if {.num\_loads > 100 }\]  
_1_

*   Query if a net is a clock net.
    

\> get\_db net:_$netName_ .is\_clock  
_True_

*   Check if a net is marked as dont\_touch.  
    
    \> get\_db net:_$netName_ .dont\_touch  
    _True_
    
*   Check if the clock signal through a net is used as the clock or as data downstream and report the pins/ports for each category.
    

Query the is\_clock\_used\_as\_clock and is\_clock\_used\_as\_data pin properties and of the net receivers to find their downstream usage.

\> get\_db net:_$netName_ .loads -if {.is\_clock\_used\_as\_clock} -computed  
_pin:chip\_top/RAM\_128x16\_TEST\_INST/CPF\_LS\_\_HIER\_INST\_1/CPF\_LS\_7\_n\_227/A_

\> get\_db net:_$netName_ .loads -if {.is\_clock\_used\_as\_data} -computed  
_pin:chip\_top/RAM\_128x16\_TEST\_INST/CPF\_LS\_\_HIER\_INST\_1/CPF\_LS\_7\_n\_227/A_

**Note:** If a clock is not propagated through pins, it will report NC (Not Computed). To get clocks propagated through the load pin and compute the new status of these attributes, use the \-computed option.

**Cell properties**

*   Get the library name and base cell name of an instance.
    

# get the library cell name of an instance  
\> get\_db inst:_$instName_ .base\_cell.name  
_SDFF\_X2_  

_# get the library names in libset/library/cell format_  
\> get\_db inst:_$instName_ .base\_cell.lib\_cells  
_lib\_cell:libset\_fast/FreePDK45\_lib\_v1.0/SDFF\_X2_  
_lib\_cell:libset\_slow/FreePDK45\_lib\_v1.0/SDFF\_X2_

# report only once the .lib files associated with an instance  
\> get\_db -unique inst:_$instName_ .lib\_cells.library.files  
_libs/liberty/FreePDK45\_lib\_v1.0\_worst.lib_  
_libs/liberty/FreePDK45\_lib\_v1.0\_typical.lib_

*   Check if an instance is marked dont\_touch exclusively, at its parent level or in the library level.
    

\> get\_db inst:_$instName_ .dont\_touch\*  
_Object: inst:chip\_top/PLLCLK\_INST_  
_dont\_touch\_sources: {{user none} {lib_ _**true**__} {parent false} {scan false}}_

**Note:** It shows that the instance is effectively dont\_touch and it is forced from the .lib library attribute.

*   Check if a cell has LVF data available in the library to enable SOCV analysis.
    

     \> get\_db inst:$instName .has\_lvf  
       _True_

*   Detect the TIE0 and TIE1 cells in the library.  
    

First, filter out output pins of all library cells and browse for pins with the “.function” property matching the “1’b0” or “1’b1” expression.

\> get\_db \[get\_db lib\_pins  -if {.direction==out }\] -expr { $obj(.function) == "1'b0" }  
_lib\_pin:libset\_fast/FreePDK45\_lib\_v1.0/LOGIC0\_X1/Z_  
_lib\_pin:libset\_slow/FreePDK45\_lib\_v1.0/LOGIC0\_X1/Z_

\> get\_db \[get\_db lib\_pins  -if {.direction==out }\] -expr { $obj(.function) == "1'b1" }  
_lib\_pin:libset\_fast/FreePDK45\_lib\_v1.0/LOGIC1\_X1/Z_  
_lib\_pin:libset\_slow/FreePDK45\_lib\_v1.0/LOGIC1\_X1/Z_

**Pin properties**

*   Get slew (transition) values of a pin for rise and fall transitions.
    

If the slew values are due to being computed through the pin, it is printed as NC. To compute values on the fly, use the \-computed option with the get\_db command.  

\> get\_db pin:_$pinName_ .slew\_max\_\*  
_Object: pin:chip\_top/DATA\_SAMPLE\_MUX\_INST/g2/Y_​  
_slew\_max\_fall:         NC_  
_slew\_max\_rise:         NC_

\> get\_db pin:_$pinName_ .slew\_max\_\* -computed  
_Object: pin:chip\_top/DATA\_SAMPLE\_MUX\_INST/g2/Y_​  
_slew\_max\_fall:         0.15_  
_slew\_max\_rise:         0.16_

\> get\_db pin:_$pinName_ .slew\_min\_\* -computed  
_Object: pin:chip\_top/DATA\_SAMPLE\_MUX\_INST/g2/Y_  
  _slew\_min\_fall:         0.127_  
  _slew\_min\_rise:         0.107_

*   Get the minimum and maximum pin voltages across all corners.
    

\> get\_db pin:_$pinName_ .power\_rail\_voltage\_m\*  
  _Object: pin:chip\_top/DATA\_SAMPLE\_MUX\_INST/g2/Y_  
    _slew\_min\_fall:         0.127_  
    _slew\_min\_rise:         0.107_

*   Get the arrival window of a pin.
    

\> get\_db pin:$pinName .arrival\_window  
_m\_rcc\_clk {max\_r\_f 24.271 23.896 min\_r\_f 23.408 22.918}_  
_m\_clk {max\_r\_f 20.792 18.211 min\_r\_f 8.708 8.624}_

*   Get the maximum transition and maximum capacitance of a pin.
    

  \> get\_db pin:$pinName .max\_transition  
   _5.0_  
  > get\_db pin:_$pinName_ .max\_capacitance  
  _0.008_

*   Check the constant value a pin is tied to.
    

    \> get\_db pin:$pinName .constant\_value  
    _1_

**Timing Arc properties**

*   Find the AOCV derate value and AOCV stage count to a cell arc present in the capture clock path.
    

\> get\_db \[get\_arcs -from _$instName_/A -to _$instName_/Z\] .aocv\_derate\_capture\_clock\_\*  -computed  
  _Object: arc:0x7f15e62e2670_  
    _aocv\_derate\_capture\_clock\_early\_fall:  0.827_  
    _aocv\_derate\_capture\_clock\_early\_rise:  0.827_  
    _aocv\_derate\_capture\_clock\_late\_fall:  1.173_  
    _aocv\_derate\_capture\_clock\_late\_rise:  1.173_

    \> get\_db \[get\_arcs -from _$instName_/A -to _$instName_/Z\] .aocv\_stage\_count\_capture\_clock\_\*computed  
      _Object: arc:0x7f15e62e2670_  
        _aocv\_stage\_count\_capture\_clock\_early:  2.0_  
        _aocv\_stage\_count\_capture\_clock\_late:  2.0_

*   Get all timing arcs of a cell and its arc type.
    

\> get\_db inst:_$instName_ .arcs -foreach { puts " $obj(.from\_pin.name) -> $obj(.to\_pin.name) ($obj(.timing\_type))" }  
 _RS3/CK -> RS3/CK (min\_pulse\_width)_  
 _RS3/CK -> RS3/D (setup\_rising)_  
 _RS3/CK -> RS3/D (hold\_rising)_  
 _RS3/RN -> RS3/RN (min\_pulse\_width)_  
 _RS3/CK -> RS3/RN (recovery\_rising)_  
 _RS3/CK -> RS3/RN (removal\_rising)_  
 _RS3/CK -> RS3/Q (rising\_edge)_  
 _RS3/RN -> RS3/Q (clear)_  
 _RS3/RN -> RS3/Q (clear)_  
 _RS3/CK -> RS3/QN (rising\_edge)_  
 _RS3/RN -> RS3/QN (preset)_  
 _RS3/RN -> RS3/QN (preset)_  
_12_

**Clock properties**

*   Find the clock period of a clock in a particular analysis view.
    

\> get\_db \[get\_db clocks _$clockName_ -index {view default\_emulate\_view}\] .period  
  _8.0_

*   Find the clock waveform in a particular analysis view.
    

\> get\_db \[get\_db clocks _$clockName_ -index {view _$viewName_}\] .waveform     
  _0.000000 7.500000_

*   If a clock is a generated clock, find the master clock, generated clock source, edge relationship, and master clock source pin.
    

    \> get\_db \[get\_db clocks _$clockName_ -index {view viewName1}\] .is\_generated  
      _True_

    \> get\_db \[get\_db clocks _$clockName_ -index {view _$viewName_}\] .sources  
     _hpin:chip\_ic/u\_top/u\_core/testreg\_inst/m\_rcc_  
     
    \> get\_db \[get\_db clocks _$clockName_ -index {view _$viewName_}\] .master\_clock.base\_name  
      _ref\_clk_

    \> get\_db \[get\_db clocks _$clockName_ -index {view _$viewName_}\] .edge\*   
      _Object: clock:chip\_ic/viewName1/m\_rcc_  
        _edge\_shift:            no\_value_  
        _edges:                 {{ 2 ,4 ,6 }}_

    \> get\_db \[get\_db clocks _$clockName_ -index {view _$viewName_}\] .master\_source.name  
      _PAD\_CLOCK/Z_