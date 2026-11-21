// banco_registros.v
// Banco de 32 registros de 32 bits con 2 puertos de lectura y 1 de escritura.
//  - Lectura combinacional (DR1, DR2).
//  - Escritura en el flanco de subida del reloj cuando RegWrite = 1.
//  - $zero (registro 0) siempre vale 0 y se descartan las escrituras a el.
// Se precarga con $readmemh desde el archivo indicado en ARCHIVO.
module banco_registros #(parameter ARCHIVO = "mem/regs_init.hex") (
    input         clk,
    input         RegWrite,
    input  [4:0]  AR1,      // rs
    input  [4:0]  AR2,      // rt
    input  [4:0]  AW,       // registro destino
    input  [31:0] DW,       // dato a escribir
    output [31:0] DR1,
    output [31:0] DR2
);
    reg [31:0] regs [0:31];
    integer i;

    initial begin
        for (i = 0; i < 32; i = i + 1)
            regs[i] = 32'd0;
        $readmemh(ARCHIVO, regs);
    end

    // lectura (si se pide $zero se regresa 0)
    assign DR1 = (AR1 == 5'd0) ? 32'd0 : regs[AR1];
    assign DR2 = (AR2 == 5'd0) ? 32'd0 : regs[AR2];

    // escritura sincrona, nunca en $zero
    always @(posedge clk) begin
        if (RegWrite && (AW != 5'd0))
            regs[AW] <= DW;
    end
endmodule
