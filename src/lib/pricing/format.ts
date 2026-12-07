export function formatRs(amount: number): string {
  const rounded = Math.round(amount);
  const negative = rounded < 0;
  const digits = Math.abs(rounded).toString();
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",")},${lastThree}` : lastThree;
  return `${negative ? "-" : ""}Rs ${grouped}`;
}

export function formatLakh(amount: number): string {
  const value = amount / 100000;
  if (value >= 100) {
    const crore = amount / 10000000;
    return `Rs ${trim(crore)} crore`;
  }
  return `Rs ${trim(value)} lakh`;
}

function trim(value: number): string {
  return value.toFixed(2).replace(/\.?0+$/, "");
}

export function formatNumber(amount: number): string {
  return formatRs(amount).replace("Rs ", "");
}
