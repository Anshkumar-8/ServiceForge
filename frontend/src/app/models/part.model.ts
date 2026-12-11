export interface Part {
  sku: string;
  name: string;
  quantityOnHand: number;
  available: number;
}

export interface PartReservation {
  id: number;
  sku: string;
  jobId: number;
  quantity: number;
  status?: string;
}
