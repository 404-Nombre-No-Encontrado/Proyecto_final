// unidad_control.v
// Unidad de control principal. Decodifica el opcode (instr[31:26]).
// Los valores "no importa" de la tabla se dejaron en 0 (ver el reporte).
//
//          RegDst ALUSrc MemtoReg RegWrite MemRead MemWrite Branch Jump ExtOp ALUOp
//  R         1      0       0        1        0        0       0     0     0    010
//  lw        0      1       1        1        1        0       0     0     1    000
//  sw        0      1       0        0        0        1       0     0     1    000
//  beq       0      0       0        0        0        0       1     0     1    001
//  addi      0      1       0        1        0        0       0     0     1    000
//  slti      0      1       0        1        0        0       0     0     1    101
//  andi      0      1       0        1        0        0       0     0     0    011
//  ori       0      1       0        1        0        0       0     0     0    100
//  j         0      0       0        0        0        0       0     1     0    000
module unidad_control (
    input      [5:0] opcode,
    output reg       RegDst,
    output reg       ALUSrc,
    output reg       MemtoReg,
    output reg       RegWrite,
    output reg       MemRead,
    output reg       MemWrite,
    output reg       Branch,
    output reg       Jump,
    output reg       ExtOp,      // 1 = extension con signo, 0 = con ceros
    output reg [2:0] ALUOp
);
    always @(*) begin
        // por defecto (opcode no reconocido) no se hace nada
        RegDst   = 1'b0;
        ALUSrc   = 1'b0;
        MemtoReg = 1'b0;
        RegWrite = 1'b0;
        MemRead  = 1'b0;
        MemWrite = 1'b0;
        Branch   = 1'b0;
        Jump     = 1'b0;
        ExtOp    = 1'b0;
        ALUOp    = 3'b000;

        case (opcode)
            6'b000000: begin                 // tipo R
                RegDst = 1'b1;
                RegWrite = 1'b1;
                ALUOp = 3'b010;
            end
            6'b100011: begin                 // lw
                ALUSrc = 1'b1;
                MemtoReg = 1'b1;
                RegWrite = 1'b1;
                MemRead = 1'b1;
                ExtOp = 1'b1;
                ALUOp = 3'b000;
            end
            6'b101011: begin                 // sw
                ALUSrc = 1'b1;
                MemWrite = 1'b1;
                ExtOp = 1'b1;
                ALUOp = 3'b000;
            end
            6'b000100: begin                 // beq
                Branch = 1'b1;
                ExtOp = 1'b1;
                ALUOp = 3'b001;
            end
            6'b001000: begin                 // addi
                ALUSrc = 1'b1;
                RegWrite = 1'b1;
                ExtOp = 1'b1;
                ALUOp = 3'b000;
            end
            6'b001010: begin                 // slti
                ALUSrc = 1'b1;
                RegWrite = 1'b1;
                ExtOp = 1'b1;
                ALUOp = 3'b101;
            end
            6'b001100: begin                 // andi
                ALUSrc = 1'b1;
                RegWrite = 1'b1;
                ExtOp = 1'b0;
                ALUOp = 3'b011;
            end
            6'b001101: begin                 // ori
                ALUSrc = 1'b1;
                RegWrite = 1'b1;
                ExtOp = 1'b0;
                ALUOp = 3'b100;
            end
            6'b000010: begin                 // j
                Jump = 1'b1;
            end
            default: ;
        endcase
    end
endmodule
