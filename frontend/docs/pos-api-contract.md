# POS API handoff contract

This contract describes the frontend requests expected from the Sprint 2 POS backend. All request
and response fields use `snake_case`; frontend services map them to camelCase. Responses with a
body use the repository envelope:

```json
{
  "status": "success",
  "data": {},
  "message": "Request completed."
}
```

Successful responses without a body are not expected for these endpoints. Return validation and
authorization failures with an `error` status and a clear message; do not expose SQL errors,
stack traces, PIN hashes, or prescription contents.

## Shared data shapes

### Product

```text
id, name, generic_name, brand_name, category, unit, selling_price,
available_stock, requires_prescription, is_controlled, is_bnpc,
is_medicine, barcode, status
```

Money fields use MySQL `DECIMAL` and may serialize as strings. `status` is `Active` or `Inactive`.

### Transaction

```text
id, transaction_number, created_at, cashier_id, cashier_name, subtotal,
tax_amount, discount_type, discount_id_number, discount_amount, grand_total,
received_amount, change_amount, customer_name, prescription_presented,
status, items
```

`discount_type` is `none`, `senior`, or `pwd`; `status` is `COMPLETED` or `VOID`. Each item contains
`product_id`, `name`, `quantity`, `unit_price`, and `subtotal`. The frontend also accepts optional
`requires_prescription` and `is_controlled` item flags for history display. The transaction stores
only `prescription_presented`; do not store or return prescription details.

### Transaction request

```json
{
  "items": [{ "product_id": "42", "quantity": 2 }],
  "discount_type": "none",
  "discount_id_number": null,
  "bnpc_weekly_used": 0,
  "received_amount": 200,
  "customer_name": null,
  "prescription_presented": false,
  "purchase_booklet_number": null
}
```

`purchase_booklet_number` is a string or `null` and applies only to PWD transactions. The backend
decides whether to validate and store it. Local history date filters must use the pharmacy's local
calendar date rather than the UTC slice of `created_at`.

## Endpoints

All endpoints require a valid authenticated bearer token. Cashier access is restricted to that
cashier's own transactions; derive the cashier ID from the token. Administrators may filter history
by `cashier_id`.

| Method | Path                                                                    | Allowed roles                     |
| ------ | ----------------------------------------------------------------------- | --------------------------------- |
| `GET`  | `/api/pos/products?search=`                                             | Administrator, Cashier/Pharmacist |
| `GET`  | `/api/pos/products/:id`                                                 | Administrator, Cashier/Pharmacist |
| `POST` | `/api/pos/discount/validate`                                            | Administrator, Cashier/Pharmacist |
| `POST` | `/api/pos/transactions/preview`                                         | Administrator, Cashier/Pharmacist |
| `POST` | `/api/pos/transactions`                                                 | Administrator, Cashier/Pharmacist |
| `GET`  | `/api/pos/transactions?search=&status=&date_from=&date_to=&cashier_id=` | Administrator, Cashier/Pharmacist |
| `GET`  | `/api/pos/transactions/:id`                                             | Administrator, Cashier/Pharmacist |
| `POST` | `/api/pos/transactions/:id/void`                                        | Administrator, Cashier/Pharmacist |
| `GET`  | `/api/settings/void-pin`                                                | Administrator, Cashier/Pharmacist |
| `PUT`  | `/api/settings/void-pin`                                                | Administrator                     |
| `PUT`  | `/api/settings/void-pin/pin`                                            | Administrator                     |

### `GET /api/pos/products?search=`

- **Request:** optional `search` query string for product name, generic/brand name, or barcode.
- **Response:** `ApiResponse<Product[]>`.
- **Errors:** `400` for invalid query values; `401` unauthenticated; `403` wrong role.

### `GET /api/pos/products/:id`

- **Request:** product ID in the path.
- **Response:** `ApiResponse<Product>`.
- **Errors:** `401` unauthenticated; `403` wrong role; `404` product not found.

### `POST /api/pos/discount/validate`

- **Request:** `{ "id_number": "SC-100", "type": "senior" }`; `type` is `senior` or `pwd`.
- **Response:** `ApiResponse<{ "valid": boolean, "message": string }>`.
- **Errors:** `400` missing or malformed ID/type; `401` unauthenticated; `403` wrong role.

### `POST /api/pos/transactions/preview`

- **Request:** transaction request shape above. Does not create a transaction or deduct stock.
- **Response:** `ApiResponse<{ "subtotal": number|string, "tax_amount": number|string, "discount_amount": number|string, "grand_total": number|string }>`.
- **Errors:** `400` invalid items, quantity, discount data, or payment fields; `401` unauthenticated;
  `403` wrong role; `404` unknown product.

### `POST /api/pos/transactions`

- **Request:** transaction request shape above.
- **Response:** `ApiResponse<Transaction>` containing the generated transaction number, calculated
  totals, payment/change values, cashier details, status `COMPLETED`, and item snapshots.
- **Errors:** `400` invalid sale, insufficient stock, invalid discount, or payment below total;
  `401` unauthenticated; `403` wrong role; `404` unknown product; `409` stock changed during
  checkout.

### `GET /api/pos/transactions`

- **Request:** optional `search`, `status`, `date_from`, `date_to`, and `cashier_id` query values.
  `status` is `COMPLETED` or `VOID`; ignore `cashier_id` from non-administrator callers.
- **Response:** `ApiResponse<Transaction[]>`, newest first. Each result includes item snapshots.
- **Errors:** `400` invalid filter; `401` unauthenticated; `403` wrong role.

### `GET /api/pos/transactions/:id`

- **Request:** transaction ID in the path.
- **Response:** `ApiResponse<Transaction>` including item and payment details.
- **Errors:** `401` unauthenticated; `403` wrong role or transaction outside cashier scope;
  `404` transaction not found.

### `POST /api/pos/transactions/:id/void`

- **Request:** optional `{ "pin": "1234" }`; require it only when the void PIN setting is enabled.
- **Response:** `ApiResponse<Transaction>` with status `VOID`.
- **Errors:** `400` missing/incorrect PIN, already-void transaction, or invalid transaction;
  `401` unauthenticated; `403` wrong role or transaction outside cashier scope; `404` not found;
  `409` transaction cannot be voided.

### `GET /api/settings/void-pin`

- **Request:** no body.
- **Response:** `ApiResponse<{ "required": boolean }>`; cashier access is needed to choose the
  correct void confirmation flow.
- **Errors:** `401` unauthenticated; `403` role not permitted.

### `PUT /api/settings/void-pin`

- **Request:** `{ "required": boolean }`.
- **Response:** `ApiResponse<{ "required": boolean }>`.
- **Errors:** `400` invalid setting; `401` unauthenticated; `403` non-administrator.

### `PUT /api/settings/void-pin/pin`

- **Request:** `{ "current_pin": "1234", "new_pin": "5678" }`.
- **Response:** `ApiResponse<null>` and a success message.
- **Errors:** `400` missing/malformed PIN or incorrect current PIN; `401` unauthenticated;
  `403` non-administrator.

Common authentication and role errors should use `401` and `403`. Use `400` for invalid input,
`404` for missing resources, and `409` for state conflicts. The current backend standard uses the
same JSON error envelope with a human-readable `message`.

## Suggested database mapping

Follow [database/README.md](../../database/README.md): lowercase plural table names, snake_case
columns, `id` primary keys, `<singular_table>_id` foreign keys, `DECIMAL` for money, and timestamps.
This is a proposal for the backend/database team; it does not add or modify migrations.

| Table                      | Suggested columns and mapping                                                                                                                                                                                                                                                                                                                                                       |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `transactions`             | `id`, unique `transaction_number`, `cashier_id` → `users.id`, `subtotal`, `tax_amount`, `discount_type`, `discount_id_number`, `purchase_booklet_number` (nullable PWD field), `discount_amount`, `grand_total`, `received_amount`, `change_amount` (all money as `DECIMAL`), nullable `customer_name`, `prescription_presented` (`BOOLEAN`), `status`, `created_at`, `updated_at`. |
| `transaction_items`        | `id`, `transaction_id` → `transactions.id`, `product_id`, product-name snapshot `name`, `quantity`, `unit_price`, `subtotal`, `created_at`. Keep sale-time price/name snapshots even if catalog details later change.                                                                                                                                                               |
| `transaction_item_batches` | `id`, `transaction_item_id` → `transaction_items.id`, `batch_id` → the inventory batch table, `quantity`, `created_at`. One sale item may reference multiple FEFO-selected batches.                                                                                                                                                                                                 |
| `settings`                 | `id`, unique `setting_key`, `setting_value`, `created_at`, `updated_at`. Suggested keys include `void_pin_required` and a server-only hashed PIN value; never persist the clear-text PIN. Restrict access to sensitive setting values.                                                                                                                                              |

Use descriptive indexes and foreign-key names such as `idx_transactions_created_at` and
`fk_transaction_items_transaction_id`. Keep the POS audit module name exactly `POS` to match the
existing audit-log module convention.

## Backend-only responsibilities

The frontend does not implement or enforce:

- FEFO batch selection or batch deduction.
- Real inventory stock deduction and concurrency-safe stock validation.
- Transaction number generation.
- Void PIN hashing, storage, and verification.
- POS audit logging (`module: "POS"`).
- Role enforcement and cashier transaction scoping.
- Returning voided quantities to their source batches.

The frontend's VAT, senior/PWD, and BNPC calculations are display estimates only. The backend must
recalculate and validate every amount and policy before it creates or voids a sale.
