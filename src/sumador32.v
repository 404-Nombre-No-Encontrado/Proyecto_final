// sumador32.v
// Sumador combinacional de 32 bits (se usa para PC+4 y para el destino de beq).
module sumador32 (
    input  [31:0] a,
    input  [31:0] b,
    output [31:0] y
);
    assign y = a + b;
endmodule
