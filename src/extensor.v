// extensor.v
// Extensor de inmediato de 16 a 32 bits.
//   ExtOp = 1 -> extension con signo  (addi, slti, lw, sw, beq)
//   ExtOp = 0 -> extension con ceros  (andi, ori)
module extensor (
    input  [15:0] inm,
    input         ExtOp,
    output [31:0] inm_ext
);
    assign inm_ext = ExtOp ? {{16{inm[15]}}, inm} : {16'b0, inm};
endmodule
