# sim/correr.do
# Uso (desde la RAIZ del repositorio, en la consola de ModelSim):
#     set tb tb_formato_R        ;# o tb_formato_I, o tb_saltos
#     do sim/correr.do
if {![file exists work]} { vlib work }
eval vlog +incdir+tb [glob src/*.v] tb/$tb.v
vsim -voptargs=+acc work.$tb

add wave -divider {Reloj y PC}
add wave -radix hex sim:/$tb/dut/clk
add wave -radix hex sim:/$tb/dut/pc
add wave -radix hex sim:/$tb/dut/pc_mas4
add wave -radix hex sim:/$tb/dut/pc_sig
add wave -divider {Instruccion}
add wave -radix hex sim:/$tb/dut/instr
add wave -radix bin sim:/$tb/dut/opcode
add wave -radix bin sim:/$tb/dut/funct
add wave -radix unsigned sim:/$tb/dut/rs
add wave -radix unsigned sim:/$tb/dut/rt
add wave -radix unsigned sim:/$tb/dut/rd
add wave -radix hex sim:/$tb/dut/inm
add wave -divider {Controles}
add wave sim:/$tb/dut/RegDst
add wave sim:/$tb/dut/ALUSrc
add wave sim:/$tb/dut/MemtoReg
add wave sim:/$tb/dut/RegWrite
add wave sim:/$tb/dut/MemRead
add wave sim:/$tb/dut/MemWrite
add wave sim:/$tb/dut/Branch
add wave sim:/$tb/dut/Jump
add wave sim:/$tb/dut/ExtOp
add wave -radix bin sim:/$tb/dut/ALUOp
add wave -radix bin sim:/$tb/dut/ALUCtl
add wave -divider {Camino de datos}
add wave -radix unsigned sim:/$tb/dut/reg_destino
add wave -radix hex sim:/$tb/dut/DR1
add wave -radix hex sim:/$tb/dut/DR2
add wave -radix hex sim:/$tb/dut/inm_ext
add wave -radix hex sim:/$tb/dut/B_alu
add wave -radix hex sim:/$tb/dut/alu_result
add wave sim:/$tb/dut/Zero
add wave -radix hex sim:/$tb/dut/dato_mem
add wave -radix hex sim:/$tb/dut/dato_escritura

run -all
wave zoom full
