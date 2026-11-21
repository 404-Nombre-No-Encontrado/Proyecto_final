// tb_formato_R.v
// Testbench: instrucciones tipo R (add, sub, slt, or, and) y escritura en $zero
// Cada caso se ejecuta por separado desde el estado inicial documentado
// (mem/regs_init.hex y mem/dmem_init.hex) y dura un ciclo de reloj.
// Antes del flanco de subida se revisan controles y ALU; despues, el estado resultante.
`timescale 1ns/1ps

module tb_formato_R;
    reg clk;
    reg reset;

    mips_monociclo #(.IMEM_ARCHIVO("mem/imem_R.hex")) dut (.clk(clk), .reset(reset));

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

        // ---- R1: add $t0,$s0,$s1  (0x02114020) - suma con signo ----
        // estado inicial: $s0 = 10, $s1 = 20
        iniciar_caso("R1 add $t0,$s0,$s1", 32'h00000000, 32'h02114020);
        verificar_ctrl(dut.controles, C_R);
        verificar("ALU resultado", dut.alu_result, 32'h0000001E);
        avanzar_reloj;
        verificar("$t0 (regs[8])", dut.u_rf.regs[8], 32'h0000001E);
        verificar("PC siguiente", dut.pc, 32'h00000004);

        // ---- R2: sub $t1,$s0,$s1  (0x02114822) - resta, resultado negativo ----
        // estado inicial: $s0 = 10, $s1 = 20
        iniciar_caso("R2 sub $t1,$s0,$s1", 32'h00000004, 32'h02114822);
        verificar_ctrl(dut.controles, C_R);
        verificar("ALU resultado", dut.alu_result, 32'hFFFFFFF6);
        avanzar_reloj;
        verificar("$t1 (regs[9])", dut.u_rf.regs[9], 32'hFFFFFFF6);
        verificar("PC siguiente", dut.pc, 32'h00000008);

        // ---- R3: slt $t2,$s2,$s3  (0x0253502A) - slt verdadera ----
        // estado inicial: $s2 = -5 (0xFFFFFFFB), $s3 = 3
        iniciar_caso("R3 slt $t2,$s2,$s3", 32'h00000008, 32'h0253502A);
        verificar_ctrl(dut.controles, C_R);
        verificar("ALU resultado", dut.alu_result, 32'h00000001);
        avanzar_reloj;
        verificar("$t2 (regs[10])", dut.u_rf.regs[10], 32'h00000001);
        verificar("PC siguiente", dut.pc, 32'h0000000C);

        // ---- R4: slt $t3,$s3,$s2  (0x0272582A) - slt falsa (sin signo daría 1) ----
        // estado inicial: $s3 = 3, $s2 = -5 (0xFFFFFFFB)
        iniciar_caso("R4 slt $t3,$s3,$s2", 32'h0000000C, 32'h0272582A);
        verificar_ctrl(dut.controles, C_R);
        verificar("ALU resultado", dut.alu_result, 32'h00000000);
        avanzar_reloj;
        verificar("$t3 (regs[11])", dut.u_rf.regs[11], 32'h00000000);
        verificar("PC siguiente", dut.pc, 32'h00000010);

        // ---- R5: or $t4,$s4,$s5  (0x02956025) - or ----
        // estado inicial: $s4 = 0x0F0F0F0F, $s5 = 0x00FF00FF
        iniciar_caso("R5 or $t4,$s4,$s5", 32'h00000010, 32'h02956025);
        verificar_ctrl(dut.controles, C_R);
        verificar("ALU resultado", dut.alu_result, 32'h0FFF0FFF);
        avanzar_reloj;
        verificar("$t4 (regs[12])", dut.u_rf.regs[12], 32'h0FFF0FFF);
        verificar("PC siguiente", dut.pc, 32'h00000014);

        // ---- R6: and $t5,$s4,$s5  (0x02956824) - and ----
        // estado inicial: $s4 = 0x0F0F0F0F, $s5 = 0x00FF00FF
        iniciar_caso("R6 and $t5,$s4,$s5", 32'h00000014, 32'h02956824);
        verificar_ctrl(dut.controles, C_R);
        verificar("ALU resultado", dut.alu_result, 32'h000F000F);
        avanzar_reloj;
        verificar("$t5 (regs[13])", dut.u_rf.regs[13], 32'h000F000F);
        verificar("PC siguiente", dut.pc, 32'h00000018);

        // ---- R7: add $zero,$s0,$s1  (0x02110020) - intento de escribir en $zero ----
        // estado inicial: $s0 = 10, $s1 = 20, $zero = 0
        iniciar_caso("R7 add $zero,$s0,$s1", 32'h00000018, 32'h02110020);
        verificar_ctrl(dut.controles, C_R);
        verificar("ALU resultado", dut.alu_result, 32'h0000001E);
        avanzar_reloj;
        verificar("$zero (regs[0])", dut.u_rf.regs[0], 32'h00000000);
        verificar("PC siguiente", dut.pc, 32'h0000001C);

        resumen;
        $stop;
    end
endmodule
