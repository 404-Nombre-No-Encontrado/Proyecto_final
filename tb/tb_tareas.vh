// tb_tareas.vh
// Tareas y constantes que comparten los testbenches.
// Se incluye DENTRO del modulo del testbench con:  `include "tb_tareas.vh"
// Requiere que el testbench tenga: la instancia "dut" (mips_monociclo) y la senal "clk".

// ---- controles esperados por instruccion (se calcularon a mano, no salen del diseno) ----
//                              RegDst ALUSrc MemtoReg RegWrite | MemRead MemWrite Branch Jump | ExtOp ALUOp
localparam [11:0] C_R    = 12'b1001_0000_0010;
localparam [11:0] C_LW   = 12'b0111_1000_1000;
localparam [11:0] C_SW   = 12'b0100_0100_1000;
localparam [11:0] C_BEQ  = 12'b0000_0010_1001;
localparam [11:0] C_ADDI = 12'b0101_0000_1000;
localparam [11:0] C_SLTI = 12'b0101_0000_1101;
localparam [11:0] C_ANDI = 12'b0101_0000_0011;
localparam [11:0] C_ORI  = 12'b0101_0000_0100;
localparam [11:0] C_J    = 12'b0000_0001_0000;

// ---- archivos del estado inicial documentado ----
localparam ARCH_REGS = "mem/regs_init.hex";
localparam ARCH_DMEM = "mem/dmem_init.hex";

integer total;     // comprobaciones realizadas
integer pasan;     // comprobaciones que pasaron
integer k;

// Deja registros y memoria de datos en el estado inicial documentado.
// Asi cada caso se puede repetir desde cero.
task cargar_estado;
    begin
        for (k = 0; k < 32; k = k + 1) dut.u_rf.regs[k] = 32'd0;
        for (k = 0; k < 64; k = k + 1) dut.u_dm.mem[k]  = 32'd0;
        $readmemh(ARCH_REGS, dut.u_rf.regs);
        $readmemh(ARCH_DMEM, dut.u_dm.mem);
    end
endtask

// Compara un valor de 32 bits y cuenta PASS / FAIL
task verificar;
    input [8*32-1:0] que;
    input [31:0]     obtenido;
    input [31:0]     esperado;
    begin
        total = total + 1;
        if (obtenido === esperado) begin
            pasan = pasan + 1;
            $display("  PASS  %0s: obtenido = %h | esperado = %h", que, obtenido, esperado);
        end else
            $display("  FAIL  %0s: obtenido = %h | esperado = %h", que, obtenido, esperado);
    end
endtask

// Igual que verificar pero muestra los 12 bits de control en binario
task verificar_ctrl;
    input [11:0] obtenido;
    input [11:0] esperado;
    begin
        total = total + 1;
        if (obtenido === esperado) begin
            pasan = pasan + 1;
            $display("  PASS  controles: obtenido = %b | esperado = %b", obtenido, esperado);
        end else
            $display("  FAIL  controles: obtenido = %b | esperado = %b", obtenido, esperado);
    end
endtask

// Prepara un caso: espera el flanco de bajada, restaura el estado inicial,
// pone el PC en pc_ini y revisa que la memoria de instrucciones tenga el codigo maquina esperado.
// Despues de esta tarea se pueden observar los controles (antes del flanco de subida).
task iniciar_caso;
    input [8*32-1:0] nombre;
    input [31:0]     pc_ini;
    input [31:0]     instr_esp;
    begin
        @(negedge clk);
        cargar_estado;
        dut.u_pc.pc_actual = pc_ini;
        #1;
        $display("");
        $display("== %0s ==", nombre);
        $display("  PC inicial = %h", dut.pc);
        verificar("codigo maquina (instr)", dut.instr, instr_esp);
    end
endtask

// Aplica el flanco de subida: aqui se escriben PC, registros y memoria.
// Se espera 1 ns para leer el estado ya actualizado.
task avanzar_reloj;
    begin
        @(posedge clk);
        #1;
    end
endtask

task resumen;
    begin
        $display("");
        $display("Resumen: %0d de %0d comprobaciones PASS", pasan, total);
        if (pasan == total)
            $display("TODAS LAS PRUEBAS PASARON");
        else
            $display("HAY PRUEBAS QUE FALLARON");
    end
endtask
