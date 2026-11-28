// logica_sig_pc.v
// Logica de seleccion del siguiente PC.
//   - secuencial : PC + 4
//   - beq        : si Branch y Zero -> PC + 4 + 4 * inm_ext (extendido con signo)
//   - j          : {PC+4[31:28], indice de 26 bits, 2'b00}
// Modelo didactico: salto inmediato, sin ranura de retardo.
module logica_sig_pc (
    input  [31:0] pc,          // PC actual
    input  [31:0] inm_ext,     // inmediato de 16 bits ya extendido a 32
    input  [25:0] indice_j,    // instr[25:0]
    input         Branch,      // la instruccion es beq
    input         Zero,        // salida Zero de la ALU (rs == rt)
    input         Jump,        // la instruccion es j
    output [31:0] pc_mas4,
    output [31:0] pc_sig
);
    wire [31:0] inm_x4;
    wire [31:0] destino_beq;
    wire [31:0] pc_tras_beq;
    wire [31:0] destino_j;
    wire        tomar_beq;

    assign inm_x4    = inm_ext << 2;                       // desplazar 2 a la izquierda
    assign tomar_beq = Branch & Zero;
    assign destino_j = {pc_mas4[31:28], indice_j, 2'b00};

    // PC + 4
    sumador32 u_suma4    (.a(pc),      .b(32'd4),  .y(pc_mas4));
    // PC + 4 + inm*4
    sumador32 u_suma_beq (.a(pc_mas4), .b(inm_x4), .y(destino_beq));

    // elige entre PC+4 y el destino de beq
    mux2 #(.W(32)) u_mux_beq (.d0(pc_mas4),     .d1(destino_beq), .sel(tomar_beq), .y(pc_tras_beq));
    // elige entre lo anterior y el destino de j
    mux2 #(.W(32)) u_mux_j   (.d0(pc_tras_beq), .d1(destino_j),   .sel(Jump),      .y(pc_sig));
endmodule
