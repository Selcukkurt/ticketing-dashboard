export type PlatformStatus = "Active" | "Expiring Soon" | "Expired";
export type SettlementTrigger = "After event" | "Weekly" | "Monthly";
export type Exclusivity = "Exclusive" | "Non-exclusive" | "Event-based";
export type RefundHandler = "Platform" | "Organizer";
export type TaxResponsibility = "Organizer" | "Platform";

export type TicketPlatform = {
  id: string; // slug used in URLs
  platform: string;
  commissionRate: number;
  cardPaymentFee: number;
  serviceFeeRate?: number;
  payoutDelay: number;
  contractStart: string;
  contractEnd: string;
  daysRemaining: number;
  status: PlatformStatus;
  settlementTrigger: SettlementTrigger;
  settlementSLA: string;
  invoiceRequired: boolean;
  ibanOnFile: boolean;
  exclusivity: Exclusivity;
  refundHandledBy: RefundHandler;
  refundNotes?: string;
  taxResponsibility: TaxResponsibility;
  contractFileName?: string;
  signedDate?: string;
  notes?: string;
};

export const platforms: TicketPlatform[] = [
  {
    id: "eventix",
    platform: "Eventix",
    commissionRate: 6.5,
    cardPaymentFee: 2.9,
    serviceFeeRate: 1.2,
    payoutDelay: 7,
    contractStart: "2024-01-01",
    contractEnd: "2024-12-31",
    daysRemaining: 45,
    status: "Active",
    settlementTrigger: "After event",
    settlementSLA: "10 business days",
    invoiceRequired: true,
    ibanOnFile: true,
    exclusivity: "Exclusive",
    refundHandledBy: "Platform",
    taxResponsibility: "Organizer",
    contractFileName: "eventix-master-2024.pdf",
    signedDate: "2024-01-02",
  },
  {
    id: "xceed",
    platform: "Xceed",
    commissionRate: 8.0,
    cardPaymentFee: 3.2,
    serviceFeeRate: 1.0,
    payoutDelay: 14,
    contractStart: "2024-03-15",
    contractEnd: "2024-11-15",
    daysRemaining: 18,
    status: "Expiring Soon",
    settlementTrigger: "Weekly",
    settlementSLA: "7 calendar days",
    invoiceRequired: true,
    ibanOnFile: true,
    exclusivity: "Non-exclusive",
    refundHandledBy: "Organizer",
    refundNotes: "Organizer processes partial refunds; platform handles chargebacks.",
    taxResponsibility: "Platform",
    contractFileName: "xceed-2024.pdf",
    signedDate: "2024-03-20",
  },
  {
    id: "resident-advisor",
    platform: "Resident Advisor",
    commissionRate: 7.0,
    cardPaymentFee: 2.5,
    serviceFeeRate: 0.9,
    payoutDelay: 30,
    contractStart: "2023-06-01",
    contractEnd: "2024-06-01",
    daysRemaining: -5,
    status: "Expired",
    settlementTrigger: "Monthly",
    settlementSLA: "15 business days",
    invoiceRequired: false,
    ibanOnFile: false,
    exclusivity: "Event-based",
    refundHandledBy: "Organizer",
    taxResponsibility: "Organizer",
    contractFileName: "resident-advisor-2023.pdf",
    signedDate: "2023-06-05",
  },
];

export function findPlatformById(id: string): TicketPlatform | undefined {
  const target = id.trim().toLowerCase();
  return platforms.find((p) => p.id.toLowerCase() === target);
}
