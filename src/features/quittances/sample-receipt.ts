import type { ReceiptDocument } from './receipt-details';

/** Quittance inventée, pour montrer un modèle avant d'avoir un vrai paiement. */
export const SAMPLE_RECEIPT: ReceiptDocument = {
  receipt: { id: 'exemple', paymentId: 'exemple', number: 'Q-2026-10-0001', issuedAt: '2026-10-05' },
  payment: {
    id: 'exemple',
    leaseId: 'exemple',
    period: '2026-10',
    amount: 150_000,
    method: 'wave',
    status: 'confirme',
    paidAt: '2026-10-05',
  },
  lease: {
    id: 'exemple',
    unitId: 'exemple',
    tenantId: 'exemple',
    rent: 150_000,
    dueDay: 5,
    startDate: '2026-01-01',
    endDate: '2027-12-31',
  },
  tenant: { id: 'exemple', fullName: 'Awa Ndiaye', phone: '+221 77 123 45 67' },
  unit: { id: 'exemple', propertyId: 'exemple', label: 'A1', rent: 150_000 },
  property: { id: 'exemple', name: 'Résidence Exemple', type: 'immeuble', address: 'Mermoz, Dakar' },
  partial: false,
  remaining: 0,
  previousBalance: 0,
};
