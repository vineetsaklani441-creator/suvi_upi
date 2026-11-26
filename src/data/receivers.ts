import { SimulatedReceiverRecord } from '../types/upi';

export const SIMULATED_RECEIVER_REGISTRY: SimulatedReceiverRecord[] = [
  {
    id: 'freshmart.groceries@okicici',
    label: 'FreshMart Groceries (Demo)',
    isFamiliar: true,
    simulatedReports: 0,
    note: 'Routine local merchant in demo data',
  },
  {
    id: 'anjali.sharma@oksbi',
    label: 'Anjali Sharma (Demo Contact)',
    isFamiliar: true,
    simulatedReports: 0,
    note: 'Trusted personal contact in demo data',
  },
  {
    id: 'refund.desk99@okaxis',
    label: 'Unverified Refund Handle (Demo)',
    isFamiliar: false,
    simulatedReports: 38,
    note: 'Flagged for fake refund lures in demo registry',
  },
  {
    id: 'prize.claim.upi@ybl',
    label: 'Reward Claim Handle (Demo)',
    isFamiliar: false,
    simulatedReports: 29,
    note: 'Flagged for cashback/lottery bait in demo registry',
  },
  {
    id: 'quickserve.support@okaxis',
    label: 'Unverified Support Handle (Demo)',
    isFamiliar: false,
    simulatedReports: 7,
    note: 'Elevated collect requests in demo registry',
  },
];
