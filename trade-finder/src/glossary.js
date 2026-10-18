// Condensed from the guide's "Options 101" section and glossary appendix.

export const BASICS = [
  {
    en: ['Option', 'A contract giving the right, but not the obligation, to buy or sell a stock at a set price (the strike) until a set date (the expiration).'],
    es: ['Opción', 'Contrato que da el derecho, pero no la obligación, de comprar o vender una acción a un precio fijo (strike) hasta una fecha fija (vencimiento).'],
  },
  {
    en: ['Call', 'The right to buy. Used when you expect the stock to rise.'],
    es: ['Call', 'El derecho a comprar. Se usa cuando esperas que la acción suba.'],
  },
  {
    en: ['Put', 'The right to sell. Used when you expect the stock to fall.'],
    es: ['Put', 'El derecho a vender. Se usa cuando esperas que la acción baje.'],
  },
  {
    en: ['Premium', 'The price of an option, quoted per share. One contract covers 100 shares, so a $2.50 premium costs $250.'],
    es: ['Prima', 'El precio de una opción, cotizado por acción. Un contrato cubre 100 acciones, así que una prima de $2.50 cuesta $250.'],
  },
  {
    en: ['Intrinsic vs. extrinsic value', 'Intrinsic: how far in the money the option is (or zero). Extrinsic (time value): everything else, which shrinks as expiration nears.'],
    es: ['Valor intrínseco vs. extrínseco', 'Intrínseco: cuánto está dentro del dinero la opción (o cero). Extrínseco (valor temporal): el resto, que disminuye al acercarse el vencimiento.'],
  },
  {
    en: ['Backtest', 'Replaying a rule on past prices to see how it would have done. Useful, but easy to over-fit: a rule that won 10 of 13 times may not keep working.'],
    es: ['Backtest', 'Aplicar una regla a precios pasados para ver cómo le habría ido. Útil, pero fácil de sobreajustar: una regla que ganó 10 de 13 veces puede dejar de funcionar.'],
  },
];

export const GLOSSARY = [
  ['ATM (at-the-money)', 'Strike equal or close to the stock price.', 'ATM (en el dinero)', 'Strike igual o cercano al precio de la acción.'],
  ['ITM (in-the-money)', 'Call with strike below the stock price, or put with strike above it.', 'ITM (dentro del dinero)', 'Call con strike bajo el precio de la acción, o put con strike sobre él.'],
  ['OTM (out-of-the-money)', 'No intrinsic value: call strike above the price, or put strike below it.', 'OTM (fuera del dinero)', 'Sin valor intrínseco: strike del call sobre el precio, o del put bajo él.'],
  ['Strike price', 'The price at which the stock may be bought or sold.', 'Precio de ejercicio (strike)', 'El precio al que se puede comprar o vender la acción.'],
  ['Expiration date', 'The date the option expires.', 'Fecha de vencimiento', 'La fecha en que vence la opción.'],
  ['Delta', 'How much the option price changes for a $1 move in the stock.', 'Delta', 'Cuánto cambia el precio de la opción por cada $1 que se mueve la acción.'],
  ['Gamma', 'How fast delta changes for a $1 move in the stock.', 'Gamma', 'Qué tan rápido cambia la delta por cada $1 que se mueve la acción.'],
  ['Theta', 'Time decay: how much value an option loses each day.', 'Theta', 'Decaimiento temporal: cuánto valor pierde una opción cada día.'],
  ['Vega', 'How much the option price changes when volatility changes.', 'Vega', 'Cuánto cambia el precio de la opción cuando cambia la volatilidad.'],
  ['Rho', 'How much the option price changes for a 1-point move in interest rates.', 'Rho', 'Cuánto cambia el precio de la opción por un punto de cambio en la tasa de interés.'],
  ['Implied volatility', 'The volatility implied by current option prices.', 'Volatilidad implícita', 'La volatilidad que implican los precios actuales de las opciones.'],
  ['Historical volatility', 'How much the price has actually moved in the past.', 'Volatilidad histórica', 'Cuánto se ha movido realmente el precio en el pasado.'],
  ['Near / mid / far-term', 'Expiring in the next 3 months / 4–6 months / 7–12 months.', 'Corto / mediano / largo plazo', 'Vencen en los próximos 3 meses / 4–6 meses / 7–12 meses.'],
  ['LEAPS', 'Options expiring more than a year away.', 'LEAPS', 'Opciones que vencen en más de un año.'],
  ['Vertical spread', 'Buy one option and sell another of the same type and expiration at a different strike.', 'Spread vertical', 'Comprar una opción y vender otra del mismo tipo y vencimiento con distinto strike.'],
  ['Calendar spread', 'Sell one expiration and buy another at the same strike.', 'Spread calendario', 'Vender un vencimiento y comprar otro con el mismo strike.'],
  ['Support / resistance', 'Price levels where buying (support) or selling (resistance) tends to stop a move.', 'Soporte / resistencia', 'Niveles donde la compra (soporte) o la venta (resistencia) suelen frenar un movimiento.'],
  ['SMA / EMA', 'Simple and exponential moving averages of closing prices; the EMA weights recent days more.', 'SMA / EMA', 'Medias móviles simple y exponencial del cierre; la EMA da más peso a los días recientes.'],
  ['RSI', 'Relative Strength Index, 0–100. Under 30 is often called oversold, over 70 overbought.', 'RSI', 'Índice de fuerza relativa, 0–100. Menos de 30 suele llamarse sobreventa, más de 70 sobrecompra.'],
  ['Risk/reward', 'How much you risk compared with how much you aim to make.', 'Riesgo/beneficio', 'Cuánto arriesgas comparado con cuánto buscas ganar.'],
];
