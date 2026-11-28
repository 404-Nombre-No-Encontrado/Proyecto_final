// tb_saltos.v
// Testbench: saltos: beq tomado, beq no tomado y j
// Cada caso se ejecuta por separado desde el estado inicial documentado
// (mem/regs_init.hex y mem/dmem_init.hex) y dura un ciclo de reloj.
// Antes del flanco de subida se revisan controles y ALU; despues, el estado resultante.
`timescale 1ns/1ps

module tb_saltos;
    reg clk;
    reg reset;

    mips_monociclo #(.IMEM_ARCHIVO("mem/imem_saltos.hex")) dut (.clk(clk), .reset(reset));

    // reloj de 10 ns
    initial clk = 1'b0;
    always #5 clk = ~clk;

    `include "tb_tareas.vh"

    initial begin
        total = 0;
        pasan = 0;
        reset = 1'b1;
        @(posedge clk);
        #1 reset = 1'b0;

        // ---- B1: beq $v0,$v1,-3  (0x1043FFFD) - beq tomado, desplazamiento negativo ----
        // estado inicial: $v0 = 7, $v1 = 7
        iniciar_caso("B1 beq $v0,$v1,-3", 32'h00000020, 32'h1043FFFD);
        verificar_ctrl(dut.controles, C_BEQ);
        verificar("ALU resultado ($v0-$v1)", dut.alu_result, 32'h00000000);
        verificar("Zero", dut.Zero, 32'h00000001);
        avanzar_reloj;
        verificar("PC siguiente (PC+4+4*(-3))", dut.pc, 32'h00000018);

        // ---- B2: beq $s0,$s1,2  (0x12110002) - beq no tomado ----
        // estado inicial: $s0 = 10, $s1 = 20
        iniciar_caso("B2 beq $s0,$s1,2", 32'h00000030, 32'h12110002);
        verificar_ctrl(dut.controles, C_BEQ);
        verificar("ALU resultado ($s0-$s1)", dut.alu_result, 32'hFFFFFFF6);
        verificar("Zero", dut.Zero, 32'h00000000);
        avanzar_reloj;
        verificar("PC siguiente (PC+4)", dut.pc, 32'h00000034);

        // ---- J1: j 0x0000010  (0x08000010) - salto j con bits superiores de PC+4 distintos de cero ----
        // estado inicial: $zero = 0 (sin registros involucrados)
        iniciar_caso("J1 j 0x0000010", 32'h10000008, 32'h08000010);
        verificar_ctrl(dut.controles, C_J);
        avanzar_reloj;
        verificar("PC siguiente (j)", dut.pc, 32'h10000040);

        resumen;
        $stop;
    end
endmodule
