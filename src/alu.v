// alu.v
// ALU de 32 bits. Operaciones segun ALUCtl:
//   0000 AND | 0001 OR | 0010 suma | 0110 resta | 0111 slt (con signo)
// Zero vale 1 cuando el resultado es 0 (lo usa beq con la resta).
module alu (
    input      [31:0] A,
    input      [31:0] B,
    input      [3:0]  ALUCtl,
    output reg [31:0] Resultado,
    output            Zero
);
    always @(*) begin
        case (ALUCtl)
            4'b0000: Resultado = A & B;
            4'b0001: Resultado = A | B;
            4'b0010: Resultado = A + B;
            4'b0110: Resultado = A - B;
            4'b0111: Resultado = ($signed(A) < $signed(B)) ? 32'd1 : 32'd0;
            default: Resultado = 32'd0;
        endcase
    end

    assign Zero = (Resultado == 32'd0);
endmodule
