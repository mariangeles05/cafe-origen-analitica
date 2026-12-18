const ventas = require("./datos.js");
const catalogo = require("./catalogo.js");
const { construirReporte } = require("./reporte.js");
const { comboRegalo } = require("./combos.js");
const { mejorSemana } = require("./ventanas.js");
const {
  totalVendido,
  ticketPromedio,
  ventaMayor,
  totalPorCiudad,
  topProductosPorValor,
  clientesRecurrentesSet,
  primerClienteUnico,
} = require("./analitica.js");

const base = ventas[0];
const casos = [
  ["Vacío: totalVendido([])", () => totalVendido([])],
  ["Vacío: ticketPromedio([])", () => ticketPromedio([])],
  ["Vacío: ventaMayor([])", () => ventaMayor([])],
  ["Vacío: totalPorCiudad([])", () => JSON.stringify(totalPorCiudad([]))],
  ["Vacío: clientesRecurrentesSet([])", () => JSON.stringify(clientesRecurrentesSet([]))],
  ["Vacío: comboRegalo([], 87000)", () => comboRegalo([], 87000)],
  ["Repetido: misma venta 3 veces, recurrentes", () => JSON.stringify(clientesRecurrentesSet([base, base, base]))],
  ["Repetido: 'Bogotá' y 'Bogotá ' en totalPorCiudad", () => JSON.stringify(totalPorCiudad([{ ...base, ciudad: "Bogotá" }, { ...base, ciudad: "Bogotá " }]))],
  ["Repetido: todos los clientes repiten, primerClienteUnico", () => primerClienteUnico([base, base])],
  ["Extremo: cantidad 0 en ticketPromedio", () => ticketPromedio([{ ...base, cantidad: 0 }])],
  ["Extremo: cantidad 1.000.000", () => totalVendido([{ ...base, cantidad: 1000000 }])],
  ["Extremo: top 10 con 5 productos", () => topProductosPorValor(ventas, 10).length],
  ["Extremo: top 0", () => topProductosPorValor(ventas, 0).length],
  ["Extremo: mejorSemana con 3 días y k = 7", () => mejorSemana([1, 2, 3], 7)],
  ["Extremo: comboRegalo sin pareja (1.000)", () => comboRegalo(catalogo, 1000)],
  ["Extremo: reporte con []", () => construirReporte([]).split("\n").length + " líneas, sin error"],
];

for (const [nombre, probar] of casos) {
  try {
    console.log(`${nombre} -> ${probar()}`);
  } catch (error) {
    console.log(`${nombre} -> ERROR: ${error.message}`);
  }
}