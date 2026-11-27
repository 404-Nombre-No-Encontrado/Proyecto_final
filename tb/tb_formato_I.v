// tb_formato_I.v
// Testbench: instrucciones tipo I (addi, slti, andi, ori, lw, sw)
// Cada caso se ejecuta por separado desde el estado inicial documentado
// (mem/regs_init.hex y mem/dmem_init.hex) y dura un ciclo de reloj.
// Antes del flanco de subida se revisan controles y ALU; despues, el estado resultante.
`timescale 1ns/1ps

module tb_formato_I;
    reg clk;
    reg reset;

    mips_monociclo #(.IMEM_ARCHIVO("mem/imem_I.hex")) dut (.clk(clk), .reset(reset));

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

        // ---- I1: addi $t0,$a0,100  (0x20880064) - addi con inmediato positivo ----
        // estado inicial: $a0 = 50
        iniciar_caso("I1 addi $t0,$a0,100", 32'h00000000, 32'h20880064);
        verificar_ctrl(dut.controles, C_ADDI);
        verificar("ALU resultado", dut.alu_result, 32'h00000096);
        avanzar_reloj;
        verificar("$t0 (regs[8])", dut.u_rf.regs[8], 32'h00000096);
        verificar("PC siguiente", dut.pc, 32'h00000004);

        // ---- I2: addi $t1,$a0,-30  (0x2089FFE2) - addi con inmediato negativo ----
        // estado inicial: $a0 = 50
        iniciar_caso("I2 addi $t1,$a0,-30", 32'h00000004, 32'h2089FFE2);
        verificar_ctrl(dut.controles, C_ADDI);
        verificar("ALU resultado", dut.alu_result, 32'h00000014);
        avanzar_reloj;
        verificar("$t1 (regs[9])", dut.u_rf.regs[9], 32'h00000014);
        verificar("PC siguiente", dut.pc, 32'h00000008);

        // ---- I3: slti $t2,$a1,-5  (0x28AAFFFB) - slti verdadera con inmediato negativo ----
        // estado inicial: $a1 = -10 (0xFFFFFFF6)
        iniciar_caso("I3 slti $t2,$a1,-5", 32'h00000008, 32'h28AAFFFB);
        verificar_ctrl(dut.controles, C_SLTI);
        verificar("ALU resultado", dut.alu_result, 32'h00000001);
        avanzar_reloj;
        verificar("$t2 (regs[10])", dut.u_rf.regs[10], 32'h00000001);
        verificar("PC siguiente", dut.pc, 32'h0000000C);

        // ---- I4: slti $t3,$a2,5  (0x28CB0005) - slti falsa ----
        // estado inicial: $a2 = 9
        iniciar_caso("I4 slti $t3,$a2,5", 32'h0000000C, 32'h28CB0005);
        verificar_ctrl(dut.controles, C_SLTI);
        verificar("ALU resultado", dut.alu_result, 32'h00000000);
        avanzar_reloj;
        verificar("$t3 (regs[11])", dut.u_rf.regs[11], 32'h00000000);
        verificar("PC siguiente", dut.pc, 32'h00000010);

        // ---- I5: andi $t4,$s6,0x8001  (0x32CC8001) - andi con bit 15 = 1 (extensión con ceros) ----
        // estado inicial: $s6 = 0xFFFFFFFF
        iniciar_caso("I5 andi $t4,$s6,0x8001", 32'h00000010, 32'h32CC8001);
        verificar_ctrl(dut.controles, C_ANDI);
        verificar("ALU resultado", dut.alu_result, 32'h00008001);
        avanzar_reloj;
        verificar("$t4 (regs[12])", dut.u_rf.regs[12], 32'h00008001);
        verificar("PC siguiente", dut.pc, 32'h00000014);

        // ---- I6: ori $t5,$s7,0x8000  (0x36ED8000) - ori con bit 15 = 1 (extensión con ceros) ----
        // estado inicial: $s7 = 0x00010001
        iniciar_caso("I6 ori $t5,$s7,0x8000", 32'h00000014, 32'h36ED8000);
        verificar_ctrl(dut.controles, C_ORI);
        verificar("ALU resultado", dut.alu_result, 32'h00018001);
        avanzar_reloj;
        verificar("$t5 (regs[13])", dut.u_rf.regs[13], 32'h00018001);
        verificar("PC siguiente", dut.pc, 32'h00000018);

        // ---- I7: lw $t6,8($t8)  (0x8F0E0008) - lw con desplazamiento positivo ----
        // estado inicial: $t8 = 0x20, mem[0x28] = 0xDEADBEEF
        iniciar_caso("I7 lw $t6,8($t8)", 32'h00000018, 32'h8F0E0008);
        verificar_ctrl(dut.controles, C_LW);
        verificar("Direccion (ALU) = $t8 + 8", dut.alu_result, 32'h00000028);
        verificar("Dato leido de memoria", dut.dato_mem, 32'hDEADBEEF);
        avanzar_reloj;
        verificar("$t6 (regs[14])", dut.u_rf.regs[14], 32'hDEADBEEF);
        verificar("PC siguiente", dut.pc, 32'h0000001C);

        // ---- I8: sw $k0,-4($t9)  (0xAF3AFFFC) - sw con desplazamiento negativo ----
        // estado inicial: $t9 = 0x30, $k0 = 0xCAFEBABE, mem[0x2C] = 0x11111111
        iniciar_caso("I8 sw $k0,-4($t9)", 32'h0000001C, 32'hAF3AFFFC);
        verificar_ctrl(dut.controles, C_SW);
        verificar("Direccion (ALU) = $t9 - 4", dut.alu_result, 32'h0000002C);
        verificar("Dato a escribir (DR2)", dut.DR2, 32'hCAFEBABE);
        avanzar_reloj;
        verificar("mem[0x2C] (mem[11])", dut.u_dm.mem[11], 32'hCAFEBABE);
        verificar("PC siguiente", dut.pc, 32'h00000020);

        resumen;
        $stop;
    end
endmodule
