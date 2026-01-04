import { findPlatformById } from "./platforms";
import { TAX_RATE } from "./mock-events";

export type EventPlatformSale = {
  platformId: string;
  platformName: string;
  ticketsSold: number;
  grossRevenue: number;
  commission: number;
  cardFee: number;
  serviceFee: number;
  platformEarnings: number;
  taxes: number;
  netRevenue: number;
};

/**
 * Get platform sales breakdown for an event
 * This is mock data - in reality, an event can be sold on multiple platforms
 */
export function getEventPlatformSales(
  eventId: string,
  year?: number | "all"
): EventPlatformSale[] {
  // Mock platform sales data per event
  // In reality, this would come from a database
  const eventPlatformMap: Record<string, Array<{ platformId: string; ticketsSold: number; grossRevenue: number }>> = {
    "1": [
      { platformId: "eventix", ticketsSold: 2500, grossRevenue: 175000 },
      { platformId: "xceed", ticketsSold: 1200, grossRevenue: 84000 },
      { platformId: "resident-advisor", ticketsSold: 500, grossRevenue: 35000 },
    ],
    "2": [
      { platformId: "eventix", ticketsSold: 500, grossRevenue: 40000 },
      { platformId: "xceed", ticketsSold: 250, grossRevenue: 20000 },
    ],
    "3": [
      { platformId: "xceed", ticketsSold: 300, grossRevenue: 21000 },
    ],
    "4": [
      { platformId: "eventix", ticketsSold: 800, grossRevenue: 56000 },
    ],
    "5": [
      { platformId: "resident-advisor", ticketsSold: 480, grossRevenue: 33600 },
    ],
    "6": [
      { platformId: "eventix", ticketsSold: 1100, grossRevenue: 77000 },
    ],
  };

  const sales = eventPlatformMap[eventId] || [];
  
  return sales.map((sale) => {
    const platform = findPlatformById(sale.platformId);
    if (!platform) {
      // Skip if platform not found
      return null;
    }

    const commission = sale.grossRevenue * (platform.commissionRate / 100);
    const cardFee = sale.grossRevenue * (platform.cardPaymentFee / 100);
    const serviceFee = platform.serviceFeeRate
      ? sale.grossRevenue * (platform.serviceFeeRate / 100)
      : 0;
    const platformEarnings = commission + cardFee + serviceFee;
    const taxes = sale.grossRevenue * TAX_RATE;
    const netRevenue = sale.grossRevenue - platformEarnings - taxes;

    return {
      platformId: platform.id,
      platformName: platform.platform,
      ticketsSold: sale.ticketsSold,
      grossRevenue: sale.grossRevenue,
      commission,
      cardFee,
      serviceFee,
      platformEarnings,
      taxes,
      netRevenue,
    };
  }).filter((sale): sale is EventPlatformSale => sale !== null);
}










