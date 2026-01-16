export type AppRole = 'admin' | 'sales' | 'manager';
export type QuotationStatus = 'draft' | 'sent' | 'follow_up' | 'approved' | 'rejected' | 'converted';
export type PricingType = 'standard' | 'dealer' | 'wholesale' | 'retail';

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  created_at: string;
}

export interface Product {
  id: string;
  product_code: string;
  product_name: string;
  category: string;
  size_variant: string | null;
  brand: string | null;
  unit: string;
  base_price: number;
  gst_percentage: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  customer_name: string;
  company_name: string | null;
  mobile: string | null;
  email: string | null;
  gst_number: string | null;
  address: string | null;
  pricing_type: PricingType;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Quotation {
  id: string;
  quotation_number: string;
  customer_id: string | null;
  subtotal: number;
  discount: number;
  additional_charges: number;
  gst_total: number;
  grand_total: number;
  status: QuotationStatus;
  validity_date: string | null;
  notes: string | null;
  follow_up_date: string | null;
  follow_up_notes: string | null;
  pdf_url: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  customer?: Customer;
}

export interface QuotationItem {
  id: string;
  quotation_id: string;
  product_id: string | null;
  product_name: string;
  product_code: string | null;
  quantity: number;
  rate: number;
  gst_percentage: number;
  total_amount: number;
  created_at: string;
  product?: Product;
}

export interface QuotationWithItems extends Quotation {
  items: QuotationItem[];
}
