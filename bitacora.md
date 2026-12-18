# Bitácora: Café Origen

Log of the analytics engine for Café Origen: the data, the edge cases, the decisions and how the engine evolved from v0.1 to v1.0.

## Day 1 · v0.1: the data and the report

### The data

Each record is one sale: a customer bought a product in a city on a given day. The sample has 12 sales from September 1 to 6, 2026. They are in `src/datos.js` exactly as they came, errors included, so the original data is never lost and all cleaning happens inside the functions.

| Property | Type | Meaning |
|----------|------|---------|
| `id` | number | Unique sale id (1 to 12). |
| `fecha` | string | Date as `YYYY-MM-DD`, stored as text. |
| `cliente` | string | Customer code (`C01` to `C08`). |
| `producto` | string | Product name with its size. |
| `ciudad` | string | City of the sale. |
| `cantidad` | number | Units sold. |
| `precio` | number | Unit price in Colombian pesos. Assumed per unit, because the same product always has the same price. |

The value of a sale is `cantidad × precio` (`valorVenta`).

### Edge cases found in the data

- **City spelling (`id: 5`).** `medellín` is in lowercase. Cities are grouped with a normalized key (`trim`, lowercase, then capitalized), so each city appears once. The same rule fixes the `"Bogotá "` (trailing space) bug reported in v0.1.
- **Quantity 0 (`id: 8`).** It may be a cancelled sale. It stays in the totals (it adds 0) but is left out of the average ticket, so it does not lower the average.
- **Repeated customers.** C01 buys 3 times, C02 and C03 twice. Customers are counted by unique code, not by record.

### Report results with the 12 sales

`node src/reporte.js` prints:

| Indicator | Result |
|-----------|--------|
| Total sold | $985,000 |
| Units sold | 21 |
| Largest sale | `id: 10`, Origen Huila 500 g, $168,000 |
| Average ticket | $89,545 (985,000 / 11 purchases; dividing by 12 would give $82,083) |
| Totals per city | Medellín $356,000, Bogotá $276,000, Cali $185,000, Pereira $168,000 (they add up to $985,000) |
| Top 3 products by value | Origen Huila 500 g $294,000, Origen Sierra 500 g $225,000, Prensa francesa $190,000 |

The ranking sorts a new array built with `Object.entries`, so `ventas` keeps its original order.

### Loops vs array methods

Each indicator was written first with `for...of` and then with `map`, `filter` and `reduce`. `node src/verificar.js` runs both versions on the full data, one sale, an empty array and three spellings of a city: all 12 pairs print `OK`.

### Debugging the preliminary version

| Bug | Cause | Fix |
|-----|-------|-----|
| Bogotá shown twice | Grouping by the raw city text (`"Bogotá"` and `"Bogotá "` became two keys). | `totalPorCiudad` builds the key with `nombreCiudad`. |
| Average ticket `NaN` on a day with no sales | Dividing by `ventas.length`, which was 0 (`0 / 0`). | `ticketPromedio` counts only purchases with `cantidad > 0` and returns `0` when there are none. |

## Edge case log

All cases run with `node src/casosBorde.js`.

| Type | Case | Result | How the engine handles it |
|------|------|--------|---------------------------|
| Empty | `totalVendido([])` | `0` | `0` is neutral for a sum. |
| Empty | `ticketPromedio([])` | `0` | Returns `0` before dividing, so no `NaN`. |
| Empty | `ventaMayor([])` | `null` | There is no record to return. |
| Empty | `totalPorCiudad([])` | `{}` | No cities, no keys. |
| Empty | `clientesRecurrentesSet([])` | `[]` | Nothing to count. |
| Empty | `comboRegalo([], 87000)` | `null` | No products, no pair. |
| Empty | Full report with `[]` | Runs, prints zeros | Every section has a message or an empty list. |
| Repeated | Same sale 3 times | `["C01"]` | A Set lists each customer once. |
| Repeated | `"Bogotá"` and `"Bogotá "` | One group | The city key is normalized. |
| Repeated | Every customer repeats | `primerClienteUnico` returns `null` | No customer has a count of 1. |
| Extreme | Quantity `0` | Left out of the average ticket | Only `cantidad > 0` counts as a purchase. |
| Extreme | Quantity 1,000,000 | `42000000000` | Below `Number.MAX_SAFE_INTEGER`, so the sum is exact. |
| Extreme | Top 10 with 5 products | 5 items | `slice` never goes past the end. |
| Extreme | Top 0 | 0 items | `slice(0, 0)` returns an empty list. |
| Extreme | `mejorSemana` with 3 days, `k = 7` | `null` | Checked before the first window. |
| Extreme | Gift card with no pair (1,000) | `null` | The Map finds no complement. |

## Day 2 · v0.2: how much does each algorithm cost?

### Operations by input size

`src/generador.js` creates sales of any size, and `node src/medir.js` counts one operation per visit and per comparison. My prediction before measuring was ×10 operations for the loop functions when `n` grows ×10, and no growth for `primeraVenta`. The counts confirmed it:

| n | `primeraVenta` | `totalVendido` | `ventaMayor` | `totalPorCiudad` | `clientesRecurrentes` |
|---|---|---|---|---|---|
| 100 | 1 | 100 | 200 | 200 | 4,950 |
| 1,000 | 1 | 1,000 | 2,000 | 2,000 | 499,500 |
| 10,000 | 1 | 10,000 | 20,000 | 20,000 | 49,995,000 |
| 100,000 | 1 | 100,000 | 200,000 | 200,000 | 4,999,950,000 |

### Big O of each algorithm

| Function | Time | Why |
|----------|------|-----|
| `primeraVenta` | O(1) | Reads position 0 only; 1 operation for any `n`. |
| `totalVendido`, `unidadesVendidas`, `ticketPromedio` | O(n) | One loop with fixed work per sale. |
| `ventaMayor` | O(n) | One loop with a visit and a comparison per sale (`2n`, the 2 is dropped). |
| `totalPorCiudad`, `unidadesPorProducto` | O(n) | One pass; an object lookup takes constant time. |
| `topProductosPorValor` | O(n + p log p) | One grouping pass, then a sort of the `p` products. |
| `totalCiudadCadena` | O(n) | Four passes in sequence (`4n`); steps in sequence add, they do not multiply. |
| `clientesRecurrentes` | O(n²) | A loop inside a loop compares `n(n-1)/2` pairs. |

The full table, with space complexity, a projection to 1,000,000 sales and the risk ranking, is in `RENDIMIENTO.md`.

### Diagnosis: `clientesRecurrentes`

A manual trace with 5 sales gave 10 comparisons, which matches `n(n-1)/2 = 5 × 4 / 2`. Measured times (`node src/medirRecurrentes.js`):

| Sales | Time |
|-------|------|
| 1,000 | 7.7 ms |
| 10,000 | 890 ms |
| 100,000 | 71 s |

10 times more sales meant about 100 times more time: quadratic growth. At 1,000,000 sales it would take about 2 hours. `includes` inside the inner loop is a hidden loop too, which makes the worst case even slower.

### Decision: method chain vs one pass

`totalCiudadCadena` (`map`, `filter`, `map`, `reduce`) and `totalCiudadUnaPasada` return the same value, and both are O(n) in time. The chain creates 3 intermediate arrays (O(n) memory) and was 2.4 to 8.1 times slower in my measurements; the one pass uses O(1) memory. The engine keeps `totalCiudadUnaPasada`.

### Peer review

| Reviewer | Observation | My answer |
|----------|-------------|-----------|
| Samuel Castaño | La proyección de 2 horas depende de los datos de prueba. ¿Cambiaría con otros datos? | Sí, el tiempo cambia con la cantidad de clientes distintos, pero sigue creciendo con n². Lo agregué a `RENDIMIENTO.md`. |

## Day 3 · v1.0: optimization

### Strategy per problem

| Problem | Brute force | Optimized | Strategy |
|---------|-------------|-----------|----------|
| Recurring customers | O(n²) | O(n) | Lookup table: a Set of customers already seen (or a Map of purchase counts). |
| Gift card combo ($87,000) | O(m²) | O(m) | Lookup table: a Map of prices, searching for `value − price`. |
| Star product per city | Search again for each product | O(n) | Counting with a Map of Maps (city → product → sales). |
| First unique customer | O(n²) | O(n) | Counting with a Map, then one pass to find the first with a count of 1. |
| Best week (7 days) | O(d × k) | O(d) | Sliding window: add the day that enters, subtract the one that leaves. |
| Closest pair under a budget | O(m²) | O(m log m) | Sort, then two pointers from the ends. |

### Results with the real data

| Function | Result |
|----------|--------|
| `clientesRecurrentesSet` | C01, C02, C03 (same as the original) |
| `comboRegalo(catalogo, 87000)` | Origen Huila 500 g + Origen Sierra 500 g |
| `productoEstrellaPorCiudad` | Medellín and Pereira: Origen Huila 500 g; Bogotá: Origen Nariño 250 g; Cali: Prensa francesa (three-way tie, the first one seen wins) |
| `primerClienteUnico` | C04 |
| `mejorSemana` (September) | Starts on day 24, total 3,670 (thousand pesos) |
| `parMasCercano(catalogo, 100000)` | Filtros de papel x100 + Origen Huila 1 kg, 97,000 |

Every optimized version returns the same result as its brute force (`verificarRecurrentes.js`, `verificarVentanas.js`).

### Before and after (v0.1 vs v1.0)

Operations (`node src/compararOperaciones.js`):

| Algorithm | n | v0.1 | v1.0 | Fewer operations |
|-----------|---|------|------|------------------|
| Recurring customers | 10,000 sales | 49,995,000 | 10,000 | 5,000× |
| Gift card combo (no pair) | 10,000 products | 49,995,000 | 10,000 | 5,000× |
| Best week, `k = 7` | 36,500 days | 255,458 | 36,500 | 7× |

Time of the full report (`node src/medirReporte.js`):

| Sales | v0.1 | v1.0 |
|-------|------|------|
| 10,000 | 1,159.6 ms | 15.1 ms |
| 100,000 | about 68 s | 86 ms |

The report now meets the goal of answering in under 1 second with 100,000 sales.

## What I learned

- Look at the data before writing code: spelling, zeros and repeats shaped every decision.
- Decide what an empty input returns before it becomes a bug.
- Measure how the work grows, not one time: 10 times more data meant 100 times more time in the O(n²) version.
- Most optimizations follow the same pattern: find the work that repeats, then store or reuse it, and check that the result does not change.