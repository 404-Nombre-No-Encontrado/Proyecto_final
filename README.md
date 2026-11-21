# Datapath monociclo MIPS de 32 bits

Proyecto final de Arquitectura de Computadoras - Informática (2026B).
Datapath monociclo MIPS de 32 bits en Verilog con  13 instrucciones:
`add, sub, slt, or, and, addi, slti, andi, ori, sw, lw, beq, j`.

- Reporte técnico (web): 
- Integrantes:

## Herramienta y dependencias

| | |
|---|---|
| Simulador | ModelSim |
| Lenguaje | Verilog (estilo Verilog-2001) |
| Dependencias | Ninguna adicional |
| Sistema | Linux |

## Estructura

```
src/    módulos del datapath (mips_monociclo.v es el módulo superior)
tb/     testbenches (tb_formato_R.v, tb_formato_I.v, tb_saltos.v) y tb_tareas.vh (tareas comunes)
mem/    archivos de inicialización: regs_init.hex, dmem_init.hex, imem_R.hex, imem_I.hex, imem_saltos.hex
sim/    correr.do (compila, simula y agrega las ondas)
web/    reporte técnico (HTML estático)
```

## Cómo reproducir las simulaciones

1. Abrir ModelSim y cambiar el directorio de trabajo a la **raíz de este repositorio** (`File > Change Directory`). Las rutas de los `.hex` son relativas a ella.
2. En la consola de ModelSim:

```
set tb tb_formato_R
do sim/correr.do
```

3. Repetir con `set tb tb_formato_I` y `set tb tb_saltos`.
4. En la consola aparece una línea `PASS` o `FAIL` por cada comprobación y un resumen al final. Las formas de onda quedan en la ventana *Wave*.
   El testbench termina con `$stop`, así que la simulación queda pausada y las ondas se pueden revisar.

Cada caso se ejecuta desde el estado inicial documentado (`mem/regs_init.hex` y `mem/dmem_init.hex`), por lo que se pueden repetir las veces que se quiera.

Modo consola (sin ventanas): `vsim -c -do "set tb tb_formato_R; do sim/correr.do; quit -f"`

## Estado inicial 

Ver la sección "Organización de memorias" del reporte web. Resumen: registros `$s0=10`, `$s1=20`, etc. (en `mem/regs_init.hex`),
`mem[0x28]=0xDEADBEEF` y `mem[0x2C]=0x11111111` (en `mem/dmem_init.hex`).

## Uso de IA

Aqui se dicen herramientas utlizadas, propósito, aportes y validación en su página (`web/integrante-N.html`).
