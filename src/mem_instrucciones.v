// mem_instrucciones.v
// Memoria de instrucciones: 64 palabras de 32 bits, solo lectura.
// Se precarga con $readmemh desde el archivo indicado en ARCHIVO.
// El PC es una direccion de byte alineada a 4, asi que el indice de palabra es PC/4,
// es decir PC[7:2] (como son 64 palabras solo se usan 6 bits; los bits altos del PC
// no se usan para buscar la instruccion).
module mem_instrucciones #(parameter ARCHIVO = "mem/imem_R.hex") (
    input  [31:0] direccion,      // PC
    output [31:0] instruccion
);
    reg [31:0] mem [0:63];
    integer i;

    initial begin
        for (i = 0; i < 64; i = i + 1)
            mem[i] = 32'd0;            // lo que no se precarga queda en 0
        $readmemh(ARCHIVO, mem);
    end

    assign instruccion = mem[direccion[7:2]];
endmodule
