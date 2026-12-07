const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export function formatBRL(value: number): string {
  return brlFormatter.format(Number(value) || 0);
}

export function formatDateBR(isoOrDate?: string | null): string {
  if (!isoOrDate) return '—';
  const clean = isoOrDate.slice(0, 10);
  const [y, m, d] = clean.split('-');
  if (!y || !m || !d) return isoOrDate;
  return `${d}/${m}/${y}`;
}

export function formatAccessKey(key: string): string {
  if (!key) return 'Aguardando autorização';
  return key.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

export function maskTaxIdInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 11) {
    return digits
      .replace(/^(\d{3})(\d)/, '$1.$2')
      .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1-$2');
  }
  return digits
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

export function paymentMethodLabel(method: string): string {
  const map: Record<string, string> = {
    PIX: 'Pix',
    BOLETO: 'Boleto bancário',
    CARTAO: 'Cartão de crédito',
    DINHEIRO: 'À vista / Caixa',
  };
  return map[method] || method;
}
