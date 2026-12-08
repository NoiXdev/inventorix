const money = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Formats a decimal string (as sent by the backend) for display; shared by all maintenance cost output. */
export function formatMoney(value: string | number): string {
    return money.format(Number(value));
}
