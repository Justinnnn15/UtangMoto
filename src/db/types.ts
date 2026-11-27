// types.ts — one TypeScript type for each database table.
// The field names match the column names exactly (snake_case), so a row
// read with getAllAsync<Customer>() can be used directly.
//
// Money columns end in _cents and hold whole centavos (₱12.50 = 1250).
// Date columns (date, promised_date) are 'YYYY-MM-DD'.
// created_at columns are full timestamps, e.g. '2026-11-27T02:15:00.000Z'.

export type Owner = {
  id: number;
  store_name: string;
  username: string;
  password_hash: string;
  salt: string;
  created_at: string;
  // Added in migration 2. Hash of the recovery code (never the code itself);
  // null if the owner hasn't made a recovery code yet.
  recovery_code_hash: string | null;
  recovery_salt: string | null;
};

export type Customer = {
  id: number;
  name: string;
  address: string;
  photo_path: string | null; // relative path inside the app folder, e.g. 'photos/3-1732700000000.jpg'
  created_at: string;
};

export type Utang = {
  id: number;
  customer_id: number;
  date: string;
  promised_date: string;
  total_cents: number;
  note: string | null;
  signature_path: string;
  created_at: string;
};

export type UtangItem = {
  id: number;
  utang_id: number;
  item_name: string;
  quantity: number;
  unit_price_cents: number;
};

export type Payment = {
  id: number;
  customer_id: number;
  date: string;
  amount_cents: number;
  note: string | null;
  signature_path: string;
  created_at: string;
};

export type Correction = {
  id: number;
  customer_id: number;
  amount_cents: number; // positive adds to the balance, negative lowers it
  reason: string;
  created_at: string;
};
