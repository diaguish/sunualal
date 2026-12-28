const UNITS = [
  'zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize',
  'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf',
];
const TENS = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];

function belowHundred(n: number): string {
  if (n < 20) return UNITS[n];
  const ten = Math.floor(n / 10);
  // 70 à 79 et 90 à 99 se comptent sur la dizaine d'avant : soixante-douze, quatre-vingt-douze.
  const rest = ten === 7 || ten === 9 ? (n % 10) + 10 : n % 10;
  if (rest === 0) return TENS[ten];
  const and = (rest === 1 || rest === 11) && ten < 8;
  return `${TENS[ten]}${and ? ' et ' : '-'}${UNITS[rest]}`;
}

/** `plural` : « cents » et « quatre-vingts » prennent un s, sauf devant « mille ». */
function belowThousand(n: number, plural: boolean): string {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const cent = hundreds === 0 ? '' : hundreds === 1 ? 'cent' : `${UNITS[hundreds]} cent${rest === 0 && plural ? 's' : ''}`;
  const end = rest === 0 ? '' : `${belowHundred(rest)}${rest === 80 && plural ? 's' : ''}`;
  return [cent, end].filter(Boolean).join(' ');
}

/** 150000 → « cent cinquante mille francs CFA ». Montants entiers, jusqu'au milliard exclu. */
export function amountInWords(amount: number): string {
  if (amount === 0) return 'zéro franc CFA';
  const millions = Math.floor(amount / 1_000_000);
  const thousands = Math.floor(amount / 1000) % 1000;
  const rest = amount % 1000;
  const words = [
    millions > 0 && `${belowThousand(millions, true)} million${millions > 1 ? 's' : ''}`,
    thousands > 0 && (thousands === 1 ? 'mille' : `${belowThousand(thousands, false)} mille`),
    rest > 0 && belowThousand(rest, true),
  ].filter(Boolean);
  return `${words.join(' ')} ${amount % 1_000_000 === 0 ? 'de ' : ''}franc${amount > 1 ? 's' : ''} CFA`;
}
