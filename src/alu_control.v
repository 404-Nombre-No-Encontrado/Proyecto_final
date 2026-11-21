// alu_control.v
// Control de la ALU. Recibe ALUOp (de la unidad de control) y funct (instr[5:0]).
//   ALUOp 000 -> suma  (lw, sw, addi)
//   ALUOp 001 -> resta (beq)
//   ALUOp 010 -> tipo R: depende de funct
//   ALUOp 011 -> and   (andi)
//   ALUOp 100 -> or    (ori)
//   ALUOp 101 -> slt   (slti)
// Salida ALUCtl: 0000 AND | 0001 OR | 0010 suma | 0110 resta | 0111 slt
module alu_control (
    input      [2:0] ALUOp,
    input      [5:0] funct,
    output reg [3:0] ALUCtl
);
    always @(*) begin
        case (ALUOp)
            3'b000:  ALUCtl = 4'b0010;
            3'b001:  ALUCtl = 4'b0110;
            3'b011:  ALUCtl = 4'b0000;
            3'b100:  ALUCtl = 4'b0001;
            3'b101:  ALUCtl = 4'b0111;
            3'b010: begin
                case (funct)
                    6'b100000: ALUCtl = 4'b0010;   // add
                    6'b100010: ALUCtl = 4'b0110;   // sub
                    6'b100100: ALUCtl = 4'b0000;   // and
                    6'b100101: ALUCtl = 4'b0001;   // or
                    6'b101010: ALUCtl = 4'b0111;   // slt
                    default:   ALUCtl = 4'b0010;
                endcase
            end
            default: ALUCtl = 4'b0010;
        endcase
    end
endmodule
