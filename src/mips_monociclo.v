// mips_monociclo.v
// Modulo superior: datapath monociclo MIPS de 32 bits (13 instrucciones).
// Conecta: PC, memoria de instrucciones, unidad de control, banco de registros,
// extensor, ALU, control de ALU, memoria de datos, multiplexores y logica del siguiente PC.
// Los archivos de precarga se pasan con parametros desde el testbench.
module mips_monociclo #(
    parameter IMEM_ARCHIVO = "mem/imem_R.hex",
    parameter DMEM_ARCHIVO = "mem/dmem_init.hex",
    parameter REGS_ARCHIVO = "mem/regs_init.hex"
) (
    input clk,
    input reset
);
    // ---------------- senales ----------------
    wire [31:0] pc;               // PC actual
    wire [31:0] pc_mas4;
    wire [31:0] pc_sig;           // siguiente PC
    wire [31:0] instr;            // instruccion

    // campos de la instruccion
    wire [5:0]  opcode   = instr[31:26];
    wire [4:0]  rs       = instr[25:21];
    wire [4:0]  rt       = instr[20:16];
    wire [4:0]  rd       = instr[15:11];
    wire [15:0] inm      = instr[15:0];
    wire [5:0]  funct    = instr[5:0];
    wire [25:0] indice_j = instr[25:0];

    // senales de control
    wire        RegDst, ALUSrc, MemtoReg, RegWrite, MemRead, MemWrite, Branch, Jump, ExtOp;
    wire [2:0]  ALUOp;
    wire [3:0]  ALUCtl;
    // todos los controles juntos (para verlos en el testbench y en las ondas)
    wire [11:0] controles = {RegDst, ALUSrc, MemtoReg, RegWrite,
                             MemRead, MemWrite, Branch, Jump,
                             ExtOp, ALUOp};

    // datos
    wire [4:0]  reg_destino;      // AW
    wire [31:0] DR1, DR2;
    wire [31:0] inm_ext;
    wire [31:0] B_alu;            // segundo operando de la ALU
    wire [31:0] alu_result;
    wire        Zero;
    wire [31:0] dato_mem;         // dato leido de la memoria de datos
    wire [31:0] dato_escritura;   // DW (dato que se escribe en el banco)

    // ---------------- modulos ----------------
    pc_reg u_pc (
        .clk(clk), .reset(reset), .pc_sig(pc_sig), .pc_actual(pc)
    );

    mem_instrucciones #(.ARCHIVO(IMEM_ARCHIVO)) u_im (
        .direccion(pc), .instruccion(instr)
    );

    unidad_control u_ctl (
        .opcode(opcode),
        .RegDst(RegDst), .ALUSrc(ALUSrc), .MemtoReg(MemtoReg), .RegWrite(RegWrite),
        .MemRead(MemRead), .MemWrite(MemWrite), .Branch(Branch), .Jump(Jump),
        .ExtOp(ExtOp), .ALUOp(ALUOp)
    );

    // RegDst: 0 -> rt, 1 -> rd
    mux2 #(.W(5)) u_mux_regdst (
        .d0(rt), .d1(rd), .sel(RegDst), .y(reg_destino)
    );

    banco_registros #(.ARCHIVO(REGS_ARCHIVO)) u_rf (
        .clk(clk), .RegWrite(RegWrite),
        .AR1(rs), .AR2(rt), .AW(reg_destino), .DW(dato_escritura),
        .DR1(DR1), .DR2(DR2)
    );

    extensor u_ext (
        .inm(inm), .ExtOp(ExtOp), .inm_ext(inm_ext)
    );

    // ALUSrc: 0 -> DR2, 1 -> inmediato extendido
    mux2 #(.W(32)) u_mux_alusrc (
        .d0(DR2), .d1(inm_ext), .sel(ALUSrc), .y(B_alu)
    );

    alu_control u_aluctl (
        .ALUOp(ALUOp), .funct(funct), .ALUCtl(ALUCtl)
    );

    alu u_alu (
        .A(DR1), .B(B_alu), .ALUCtl(ALUCtl), .Resultado(alu_result), .Zero(Zero)
    );

    mem_datos #(.ARCHIVO(DMEM_ARCHIVO)) u_dm (
        .clk(clk), .MemRead(MemRead), .MemWrite(MemWrite),
        .direccion(alu_result), .datos_escritura(DR2), .datos_lectura(dato_mem)
    );

    // MemtoReg: 0 -> resultado de la ALU, 1 -> dato de memoria
    mux2 #(.W(32)) u_mux_memtoreg (
        .d0(alu_result), .d1(dato_mem), .sel(MemtoReg), .y(dato_escritura)
    );

    logica_sig_pc u_sig (
        .pc(pc), .inm_ext(inm_ext), .indice_j(indice_j),
        .Branch(Branch), .Zero(Zero), .Jump(Jump),
        .pc_mas4(pc_mas4), .pc_sig(pc_sig)
    );
endmodule
