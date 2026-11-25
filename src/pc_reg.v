// pc_reg.v
// Contador de programa (PC).
// Es un registro de 32 bits que guarda una direccion de byte (multiplo de 4).
// Se actualiza solo en el flanco de subida del reloj (modelo monociclo).
module pc_reg (
    input             clk,
    input             reset,       // reset sincrono: PC = 0
    input      [31:0] pc_sig,      // siguiente PC (viene de logica_sig_pc)
    output reg [31:0] pc_actual    // PC actual
);
    always @(posedge clk) begin
        if (reset)
            pc_actual <= 32'd0;
        else
            pc_actual <= pc_sig;
    end
endmodule
