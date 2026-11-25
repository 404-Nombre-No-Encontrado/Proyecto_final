// mux2.v
// Multiplexor de 2 entradas con ancho configurable (parametro W).
// sel = 0 -> y = d0 ; sel = 1 -> y = d1
module mux2 #(parameter W = 32) (
    input  [W-1:0] d0,
    input  [W-1:0] d1,
    input          sel,
    output [W-1:0] y
);
    assign y = sel ? d1 : d0;
endmodule
