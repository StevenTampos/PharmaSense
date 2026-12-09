import type { Request, Response } from "express";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import bcrypt from "bcryptjs";
import { execute, pool, query } from "../config/database.ts";
import { recordAuditLog } from "../services/auditService.ts";

const VAT_RATE = 0.12;
const SENIOR_PWD_RATE = 0.2;
const BNPC_RATE = 0.05;
const BNPC_WEEKLY_CAP = 125;
const BNPC_SPEND_CAP = 2500;

interface ProductRow extends RowDataPacket {
  id: number;
  name: string;
  generic_name: string | null;
  brand_name: string | null;
  category: string;
  unit: string;
  selling_price: number | string;
  available_stock: number;
  requires_prescription: boolean | number;
  is_controlled: boolean | number;
  is_bnpc: boolean | number;
  is_medicine: boolean | number;
  barcode: string | null;
  status: string;
}

interface TransactionRow extends RowDataPacket {
  id: number;
  transaction_number: string;
  created_at: Date | string;
  cashier_id: number;
  cashier_name: string;
  subtotal: number | string;
  tax_amount: number | string;
  discount_type: "none" | "senior" | "pwd";
  discount_id_number: string | null;
  purchase_booklet_number: string | null;
  discount_amount: number | string;
  grand_total: number | string;
  received_amount: number | string;
  change_amount: number | string;
  customer_name: string | null;
  prescription_presented: boolean | number;
  status: "COMPLETED" | "VOID";
}

interface TransactionItemRow extends RowDataPacket {
  transaction_id: number;
  product_id: number;
  name: string;
  quantity: number;
  unit_price: number | string;
  subtotal: number | string;
  requires_prescription: boolean | number;
  is_controlled: boolean | number;
}

interface TransactionInput {
  items: Array<{ product_id: string | number; quantity: number }>;
  discount_type: "none" | "senior" | "pwd";
  discount_id_number: string | null;
  bnpc_weekly_used: number;
  received_amount: number;
  customer_name: string | null;
  prescription_presented: boolean;
  purchase_booklet_number: string | null;
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function isTrue(value: boolean | number): boolean {
  return value === true || value === 1;
}

function productResponse(product: ProductRow) {
  return {
    id: product.id,
    name: product.name,
    generic_name: product.generic_name,
    brand_name: product.brand_name,
    category: product.category,
    unit: product.unit,
    selling_price: product.selling_price,
    available_stock: product.available_stock,
    requires_prescription: isTrue(product.requires_prescription),
    is_controlled: isTrue(product.is_controlled),
    is_bnpc: isTrue(product.is_bnpc),
    is_medicine: isTrue(product.is_medicine),
    barcode: product.barcode,
    status: product.status,
  };
}

function parsePositiveId(value: unknown): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function parseInput(body: unknown): TransactionInput | null {
  if (!body || typeof body !== "object") return null;
  const value = body as Record<string, unknown>;
  const items = value.items;
  const discountType = value.discount_type;
  const idNumber = value.discount_id_number;
  const receivedAmount = value.received_amount;
  if (
    !Array.isArray(items) ||
    !["none", "senior", "pwd"].includes(String(discountType)) ||
    typeof receivedAmount !== "number" ||
    !Number.isFinite(receivedAmount) ||
    receivedAmount < 0
  ) {
    return null;
  }

  const parsedItems = items.map((item) => {
    if (!item || typeof item !== "object") return null;
    const entry = item as Record<string, unknown>;
    return {
      product_id: entry.product_id as string | number,
      quantity: entry.quantity as number,
    };
  });
  if (
    parsedItems.some(
      (item) =>
        !item ||
        parsePositiveId(item.product_id) === null ||
        !Number.isInteger(item.quantity) ||
        item.quantity <= 0,
    )
  ) {
    return null;
  }

  return {
    items: parsedItems as Array<{ product_id: string | number; quantity: number }>,
    discount_type: discountType as TransactionInput["discount_type"],
    discount_id_number:
      idNumber === null ? null : typeof idNumber === "string" ? idNumber.trim() : null,
    bnpc_weekly_used:
      typeof value.bnpc_weekly_used === "number" && Number.isFinite(value.bnpc_weekly_used)
        ? value.bnpc_weekly_used
        : 0,
    received_amount: receivedAmount,
    customer_name:
      typeof value.customer_name === "string" ? value.customer_name.trim() || null : null,
    prescription_presented: value.prescription_presented === true,
    purchase_booklet_number:
      typeof value.purchase_booklet_number === "string"
        ? value.purchase_booklet_number.trim() || null
        : null,
  };
}

function validateInput(input: TransactionInput, products: ProductRow[]): string | null {
  if (input.items.length === 0) return "At least one item is required.";
  if (new Set(input.items.map((item) => String(item.product_id))).size !== input.items.length) {
    return "Each product may appear only once in a transaction.";
  }
  if (
    input.items.some((item) => !products.some((product) => product.id === Number(item.product_id)))
  ) {
    return "One or more products were not found.";
  }
  if (input.discount_type !== "none" && !input.discount_id_number) {
    return "Discount ID number is required.";
  }
  if (input.discount_type === "none" && input.purchase_booklet_number) {
    return "Purchase booklet number applies only to PWD transactions.";
  }
  if (input.discount_type !== "pwd" && input.purchase_booklet_number) {
    return "Purchase booklet number applies only to PWD transactions.";
  }
  if (products.some((product) => product.requires_prescription && !input.prescription_presented)) {
    return "Prescription verification is required for this transaction.";
  }
  return null;
}

function calculateTotals(input: TransactionInput, products: ProductRow[]) {
  const productById = new Map(products.map((product) => [product.id, product]));
  const subtotal = roundMoney(
    input.items.reduce(
      (sum, item) =>
        sum + Number(productById.get(Number(item.product_id))!.selling_price) * item.quantity,
      0,
    ),
  );
  let taxAmount = 0;
  let discountAmount = 0;
  let bnpcRemaining = Math.max(
    0,
    Math.min(BNPC_WEEKLY_CAP, (BNPC_SPEND_CAP - Math.max(input.bnpc_weekly_used, 0)) * BNPC_RATE),
  );

  for (const item of input.items) {
    const product = productById.get(Number(item.product_id))!;
    const unitPrice = Number(product.selling_price);
    const itemSubtotal = unitPrice * item.quantity;
    let itemDiscount = 0;
    let taxableQuantity = item.quantity;

    if (product.is_bnpc && input.discount_type !== "none" && input.discount_id_number) {
      itemDiscount = Math.min(itemSubtotal * BNPC_RATE, bnpcRemaining);
      bnpcRemaining -= itemDiscount;
    } else if (
      product.is_medicine &&
      input.discount_type !== "none" &&
      input.discount_id_number &&
      !(input.discount_type === "pwd" && !input.prescription_presented)
    ) {
      const eligibleQuantity = Math.min(item.quantity, product.requires_prescription ? 30 : 7);
      taxableQuantity -= eligibleQuantity;
      itemDiscount = eligibleQuantity * unitPrice * SENIOR_PWD_RATE;
    }

    taxAmount += taxableQuantity * unitPrice * VAT_RATE;
    discountAmount += itemDiscount;
  }

  const roundedTax = roundMoney(taxAmount);
  const roundedDiscount = roundMoney(discountAmount);
  return {
    subtotal,
    tax_amount: roundedTax,
    discount_amount: roundedDiscount,
    grand_total: roundMoney(Math.max(0, subtotal + roundedTax - roundedDiscount)),
  };
}

function transactionResponse(row: TransactionRow, items: TransactionItemRow[]) {
  return {
    id: row.id,
    transaction_number: row.transaction_number,
    created_at: row.created_at,
    cashier_id: row.cashier_id,
    cashier_name: row.cashier_name,
    subtotal: row.subtotal,
    tax_amount: row.tax_amount,
    discount_type: row.discount_type,
    discount_id_number: row.discount_id_number,
    purchase_booklet_number: row.purchase_booklet_number,
    discount_amount: row.discount_amount,
    grand_total: row.grand_total,
    received_amount: row.received_amount,
    change_amount: row.change_amount,
    customer_name: row.customer_name,
    prescription_presented: isTrue(row.prescription_presented),
    status: row.status,
    items: items.map((item) => ({
      product_id: item.product_id,
      name: item.name,
      quantity: item.quantity,
      unit_price: item.unit_price,
      subtotal: item.subtotal,
      requires_prescription: isTrue(item.requires_prescription),
      is_controlled: isTrue(item.is_controlled),
    })),
  };
}

async function loadTransaction(
  id: number,
): Promise<{ row: TransactionRow; items: TransactionItemRow[] } | null> {
  const rows = await query<TransactionRow[]>(
    `SELECT t.*, CONCAT(u.first_name, ' ', u.last_name) AS cashier_name
     FROM transactions t JOIN users u ON u.id = t.cashier_id WHERE t.id = ? LIMIT 1`,
    [id],
  );
  if (rows.length === 0) return null;
  const items = await query<TransactionItemRow[]>(
    `SELECT ti.*, p.requires_prescription, p.is_controlled
     FROM transaction_items ti JOIN products p ON p.id = ti.product_id
     WHERE ti.transaction_id = ? ORDER BY ti.id`,
    [id],
  );
  return { row: rows[0], items };
}

function canAccessTransaction(req: Request, cashierId: number): boolean {
  return req.user?.role === "Administrator" || req.user?.id === cashierId;
}

export async function getProducts(req: Request, res: Response): Promise<void> {
  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const params: (string | number)[] = [];
  let condition = "status = 'Active'";
  if (search) {
    const term = `%${escapeLikePattern(search.toLowerCase())}%`;
    condition +=
      " AND (LOWER(name) LIKE ? ESCAPE '\\\\' OR LOWER(generic_name) LIKE ? ESCAPE '\\\\' OR LOWER(brand_name) LIKE ? ESCAPE '\\\\' OR barcode LIKE ? ESCAPE '\\\\')";
    params.push(term, term, term, term);
  }
  const products = await query<ProductRow[]>(
    `SELECT id, name, generic_name, brand_name, category, unit, selling_price,
      available_stock, requires_prescription, is_controlled, is_bnpc, is_medicine, barcode, status
     FROM products WHERE ${condition} ORDER BY name`,
    params,
  );
  res.json({ status: "success", data: products.map(productResponse), message: "Products loaded." });
}

export async function getProduct(req: Request, res: Response): Promise<void> {
  const id = parsePositiveId(req.params.id);
  if (id === null) {
    res.status(404).json({ status: "error", message: "Product not found." });
    return;
  }
  const products = await query<ProductRow[]>(
    `SELECT id, name, generic_name, brand_name, category, unit, selling_price,
      available_stock, requires_prescription, is_controlled, is_bnpc, is_medicine, barcode, status
     FROM products WHERE id = ? AND status = 'Active' LIMIT 1`,
    [id],
  );
  if (products.length === 0) {
    res.status(404).json({ status: "error", message: "Product not found." });
    return;
  }
  res.json({ status: "success", data: productResponse(products[0]), message: "Product loaded." });
}

export async function validateDiscount(req: Request, res: Response): Promise<void> {
  const { id_number, type } = req.body ?? {};
  if (
    typeof id_number !== "string" ||
    id_number.trim().length < 3 ||
    id_number.trim().length > 100 ||
    !["senior", "pwd"].includes(type)
  ) {
    res
      .status(400)
      .json({ status: "error", message: "A valid discount ID and type are required." });
    return;
  }
  res.json({
    status: "success",
    data: { valid: true, message: "Discount ID accepted." },
    message: "Discount ID validated.",
  });
}

async function loadProductsForInput(input: TransactionInput, lock = false): Promise<ProductRow[]> {
  const ids = input.items.map((item) => Number(item.product_id));
  const placeholders = ids.map(() => "?").join(", ");
  return query<ProductRow[]>(
    `SELECT id, name, selling_price, available_stock, requires_prescription, is_controlled, is_bnpc, is_medicine
     FROM products WHERE id IN (${placeholders}) AND status = 'Active'${lock ? " FOR UPDATE" : ""}`,
    ids,
  );
}

async function loadProductsForConnection(
  connection: Awaited<ReturnType<typeof pool.getConnection>>,
  input: TransactionInput,
): Promise<ProductRow[]> {
  const ids = input.items.map((item) => Number(item.product_id));
  const placeholders = ids.map(() => "?").join(", ");
  const [rows] = await connection.query<ProductRow[]>(
    `SELECT id, name, selling_price, available_stock, requires_prescription, is_controlled, is_bnpc, is_medicine
     FROM products WHERE id IN (${placeholders}) AND status = 'Active' FOR UPDATE`,
    ids,
  );
  return rows;
}

export async function previewTransaction(req: Request, res: Response): Promise<void> {
  const input = parseInput(req.body);
  if (!input) {
    res.status(400).json({ status: "error", message: "Invalid transaction payload." });
    return;
  }
  const products = await loadProductsForInput(input);
  const validationError = validateInput(input, products);
  if (validationError) {
    res.status(400).json({ status: "error", message: validationError });
    return;
  }
  const totals = calculateTotals(input, products);
  res.json({ status: "success", data: totals, message: "Transaction preview calculated." });
}

export async function createTransaction(req: Request, res: Response): Promise<void> {
  const input = parseInput(req.body);
  if (!input || !req.user) {
    res.status(400).json({ status: "error", message: "Invalid transaction payload." });
    return;
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const products = await loadProductsForConnection(connection, input);
    const validationError = validateInput(input, products);
    if (validationError) {
      await connection.rollback();
      res.status(400).json({ status: "error", message: validationError });
      return;
    }
    const productById = new Map(products.map((product) => [product.id, product]));
    if (
      input.items.some(
        (item) => item.quantity > productById.get(Number(item.product_id))!.available_stock,
      )
    ) {
      await connection.rollback();
      res.status(400).json({ status: "error", message: "A product has insufficient stock." });
      return;
    }
    const totals = calculateTotals(input, products);
    if (input.received_amount < totals.grand_total) {
      await connection.rollback();
      res.status(400).json({ status: "error", message: "Payment amount is below the total due." });
      return;
    }
    const transactionNumber = `PS-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO transactions
        (transaction_number, cashier_id, subtotal, tax_amount, discount_type, discount_id_number,
         purchase_booklet_number, discount_amount, grand_total, received_amount, change_amount,
         customer_name, prescription_presented)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        transactionNumber,
        req.user.id,
        totals.subtotal,
        totals.tax_amount,
        input.discount_type,
        input.discount_id_number,
        input.purchase_booklet_number,
        totals.discount_amount,
        totals.grand_total,
        input.received_amount,
        roundMoney(input.received_amount - totals.grand_total),
        input.customer_name,
        input.prescription_presented,
      ],
    );
    for (const item of input.items) {
      const product = productById.get(Number(item.product_id))!;
      const unitPrice = Number(product.selling_price);
      await connection.execute(
        `INSERT INTO transaction_items (transaction_id, product_id, name, quantity, unit_price, subtotal)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          result.insertId,
          product.id,
          product.name,
          item.quantity,
          unitPrice,
          roundMoney(unitPrice * item.quantity),
        ],
      );
      await connection.execute(
        "UPDATE products SET available_stock = available_stock - ? WHERE id = ?",
        [item.quantity, product.id],
      );
    }
    await connection.commit();
    const created = await loadTransaction(result.insertId);
    if (!created) throw new Error("Created transaction could not be loaded.");
    await recordAuditLog({
      userId: req.user.id,
      action: "CREATE_TRANSACTION",
      module: "POS",
      recordId: result.insertId,
      description: `Completed POS transaction ${transactionNumber}.`,
      ipAddress: req.ip,
      device: req.headers["user-agent"]?.toString(),
    });
    res.status(201).json({
      status: "success",
      data: transactionResponse(created.row, created.items),
      message: "Transaction completed successfully.",
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function listTransactions(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ status: "error", message: "Authentication required." });
    return;
  }
  const conditions = ["1 = 1"];
  const params: (string | number)[] = [];
  const search = typeof req.query.search === "string" ? req.query.search.trim().toLowerCase() : "";
  if (search) {
    conditions.push(
      "(LOWER(t.transaction_number) LIKE ? OR LOWER(CONCAT(u.first_name, ' ', u.last_name)) LIKE ?)",
    );
    const term = `%${escapeLikePattern(search)}%`;
    params.push(term, term);
  }
  if (typeof req.query.status === "string" && ["COMPLETED", "VOID"].includes(req.query.status)) {
    conditions.push("t.status = ?");
    params.push(req.query.status);
  }
  if (typeof req.query.date_from === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date_from)) {
    conditions.push("DATE(t.created_at) >= ?");
    params.push(req.query.date_from);
  }
  if (typeof req.query.date_to === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date_to)) {
    conditions.push("DATE(t.created_at) <= ?");
    params.push(req.query.date_to);
  }
  if (req.user.role === "Administrator" && typeof req.query.cashier_id === "string") {
    const cashierId = parsePositiveId(req.query.cashier_id);
    if (cashierId === null) {
      res.status(400).json({ status: "error", message: "Invalid cashier ID." });
      return;
    }
    conditions.push("t.cashier_id = ?");
    params.push(cashierId);
  } else if (req.user.role !== "Administrator") {
    conditions.push("t.cashier_id = ?");
    params.push(req.user.id);
  }
  const rows = await query<TransactionRow[]>(
    `SELECT t.*, CONCAT(u.first_name, ' ', u.last_name) AS cashier_name
     FROM transactions t JOIN users u ON u.id = t.cashier_id
     WHERE ${conditions.join(" AND ")} ORDER BY t.created_at DESC`,
    params,
  );
  const data = await Promise.all(
    rows.map(async (row) => {
      const items = await query<TransactionItemRow[]>(
        `SELECT ti.*, p.requires_prescription, p.is_controlled FROM transaction_items ti
       JOIN products p ON p.id = ti.product_id WHERE ti.transaction_id = ? ORDER BY ti.id`,
        [row.id],
      );
      return transactionResponse(row, items);
    }),
  );
  res.json({ status: "success", data, message: "Transactions loaded." });
}

export async function getTransaction(req: Request, res: Response): Promise<void> {
  const id = parsePositiveId(req.params.id);
  if (id === null) {
    res.status(404).json({ status: "error", message: "Transaction not found." });
    return;
  }
  const transaction = await loadTransaction(id);
  if (!transaction) {
    res.status(404).json({ status: "error", message: "Transaction not found." });
    return;
  }
  if (!canAccessTransaction(req, transaction.row.cashier_id)) {
    res
      .status(403)
      .json({ status: "error", message: "Forbidden. Transaction is outside your scope." });
    return;
  }
  res.json({
    status: "success",
    data: transactionResponse(transaction.row, transaction.items),
    message: "Transaction loaded.",
  });
}

export async function voidTransaction(req: Request, res: Response): Promise<void> {
  const id = parsePositiveId(req.params.id);
  if (id === null || !req.user) {
    res.status(404).json({ status: "error", message: "Transaction not found." });
    return;
  }
  const transaction = await loadTransaction(id);
  if (!transaction) {
    res.status(404).json({ status: "error", message: "Transaction not found." });
    return;
  }
  if (!canAccessTransaction(req, transaction.row.cashier_id)) {
    res
      .status(403)
      .json({ status: "error", message: "Forbidden. Transaction is outside your scope." });
    return;
  }
  if (transaction.row.status === "VOID") {
    res.status(400).json({ status: "error", message: "Transaction is already void." });
    return;
  }
  const settingRows = await query<RowDataPacket[]>(
    "SELECT setting_value FROM settings WHERE setting_key = 'void_pin_required' LIMIT 1",
  );
  const pinRequired = settingRows[0]?.setting_value === "true";
  const pin = req.body?.pin;
  if (pinRequired) {
    const pinRows = await query<RowDataPacket[]>(
      "SELECT setting_value FROM settings WHERE setting_key = 'void_pin_hash' LIMIT 1",
    );
    if (
      typeof pin !== "string" ||
      !pinRows[0]?.setting_value ||
      !(await bcrypt.compare(pin, pinRows[0].setting_value as string))
    ) {
      res.status(400).json({ status: "error", message: "Void PIN is missing or incorrect." });
      return;
    }
  }
  await execute("UPDATE transactions SET status = 'VOID' WHERE id = ? AND status = 'COMPLETED'", [
    id,
  ]);
  for (const item of transaction.items) {
    await execute("UPDATE products SET available_stock = available_stock + ? WHERE id = ?", [
      item.quantity,
      item.product_id,
    ]);
  }
  const updated = await loadTransaction(id);
  if (!updated) throw new Error("Voided transaction could not be loaded.");
  await recordAuditLog({
    userId: req.user.id,
    action: "VOID_TRANSACTION",
    module: "POS",
    recordId: id,
    description: `Voided POS transaction ${transaction.row.transaction_number}.`,
    ipAddress: req.ip,
    device: req.headers["user-agent"]?.toString(),
  });
  res.json({
    status: "success",
    data: transactionResponse(updated.row, updated.items),
    message: "Transaction voided successfully.",
  });
}
