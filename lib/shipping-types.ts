/** Shipping fee for one governorate, as shown to customers (client-safe type). */
export interface PublicShippingRate {
  governorate: string;
  fee: number;
}
