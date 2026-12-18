const { generarVentas } = require("./generador.js");

const recurrentesBruta = (ventas) => {
  let ops = 0;
  const recurrentes = [];
  for (let i = 0; i < ventas.length; i++) {
    for (let j = i + 1; j < ventas.length; j++) {
      ops++;
      if (ventas[i].cliente === ventas[j].cliente && !recurrentes.includes(ventas[i].cliente)) {
        recurrentes.push(ventas[i].cliente);
      }
    }
  }
  return ops;
};

const recurrentesSet = (ventas) => {
  let ops = 0;
  const vistos = new Set();
  const recurrentes = new Set();
  for (const venta of ventas) {
    ops++;
    if (vistos.has(venta.cliente)) {
      recurrentes.add(venta.cliente);
    } else {
      vistos.add(venta.cliente);
    }
  }
  return ops;
};

const comboBruta = (precios, valor) => {
  let ops = 0;
  for (let i = 0; i < precios.length; i++) {
    for (let j = i + 1; j < precios.length; j++) {
      ops++;
      if (precios[i] + precios[j] === valor) {
        return ops;
      }
    }
  }
  return ops;
};

const comboMap = (precios, valor) => {
  let ops = 0;
  const vistos = new Set();
  for (const precio of precios) {
    ops++;
    if (vistos.has(valor - precio)) {
      return ops;
    }
    vistos.add(precio);
  }
  return ops;
};

const semanaBruta = (dias, k) => {
  let ops = 0;
  for (let inicio = 0; inicio <= dias.length - k; inicio++) {
    for (let i = inicio; i < inicio + k; i++) {
      ops++;
    }
  }
  return ops;
};

const semanaVentana = (dias, k) => {
  let ops = 0;
  for (let i = 0; i < k; i++) {
    ops++;
  }
  for (let i = k; i < dias.length; i++) {
    ops++;
  }
  return ops;
};

const fila = (n, antes, despues) => ({
  n,
  "v0.1 (ops)": antes,
  "v1.0 (ops)": despues,
  "menos operaciones (veces)": Math.round(antes / despues),
});

console.log("Clientes recurrentes (n = ventas)");
console.table([100, 1000, 10000].map((n) => {
  const ventas = generarVentas(n);
  return fila(n, recurrentesBruta(ventas), recurrentesSet(ventas));
}));

console.log("Combo de regalo, peor caso sin pareja (n = productos)");
console.table([10, 100, 1000, 10000].map((n) => {
  const precios = Array.from({ length: n }, (_, i) => (i + 1) * 1000);
  return fila(n, comboBruta(precios, 1), comboMap(precios, 1));
}));

console.log("Mejor semana, k = 7 (n = días)");
console.table([30, 365, 3650, 36500].map((n) => {
  const dias = Array.from({ length: n }, () => 1);
  return fila(n, semanaBruta(dias, 7), semanaVentana(dias, 7));
}));