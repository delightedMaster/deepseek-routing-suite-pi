export function subtotal(lines) {
  let total = 0;
  for (const line of lines) total += line.price * line.quantity;
  return Math.round(total * 100) / 100;
}

export function totalWithTax(lines, taxRate) {
  let total = 0;
  for (const line of lines) total += line.price * line.quantity;
  const rounded = Math.round(total * 100) / 100;
  return Math.round((rounded + rounded * taxRate) * 100) / 100;
}

export function totalAfterDiscount(lines, percent) {
  let total = 0;
  for (const line of lines) total += line.price * line.quantity;
  const rounded = Math.round(total * 100) / 100;
  return Math.round((rounded - rounded * percent) * 100) / 100;
}
