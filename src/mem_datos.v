// mem_datos.v
// Memoria de datos: 64 palabras de 32 bits.
//  - Lectura combinacional cuando MemRead = 1 (si no, regresa 0).
//  - Escritura en el flanco de subida del reloj cuando MemWrite = 1.
// La direccion es de byte y debe estar alineada a 4; el indice de palabra es
// direccion/4 = direccion[7:2].
// Se precarga con $readmemh desde el archivo indicado en ARCHIVO.
module mem_datos #(parameter ARCHIVO = "mem/dmem_init.hex") (
    input         clk,
    input         MemRead,
    input         MemWrite,
    input  [31:0] direccion,
    input  [31:0] datos_escritura,
    output [31:0] datos_lectura
);
    reg [31:0] mem [0:63];
    integer i;

    initial begin
        for (i = 0; i < 64; i = i + 1)
            mem[i] = 32'd0;
        $readmemh(ARCHIVO, mem);
    end

    assign datos_lectura = MemRead ? mem[direccion[7:2]] : 32'd0;

    always @(posedge clk) begin
        if (MemWrite)
            mem[direccion[7:2]] <= datos_escritura;
    end
endmodule
