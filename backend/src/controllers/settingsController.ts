import type { Request, Response } from "express";
import type { RowDataPacket } from "mysql2/promise";
import bcrypt from "bcryptjs";
import { execute, query } from "../config/database.ts";

interface SettingRow extends RowDataPacket {
  setting_value: string | null;
}

async function readSetting(key: string): Promise<string | null> {
  const rows = await query<SettingRow[]>(
    "SELECT setting_value FROM settings WHERE setting_key = ? LIMIT 1",
    [key],
  );
  return rows[0]?.setting_value ?? null;
}

export async function getVoidPinSetting(_req: Request, res: Response): Promise<void> {
  const value = await readSetting("void_pin_required");
  res.json({
    status: "success",
    data: { required: value === "true" },
    message: "Void PIN setting loaded.",
  });
}

export async function setVoidPinRequired(req: Request, res: Response): Promise<void> {
  if (typeof req.body?.required !== "boolean") {
    res.status(400).json({ status: "error", message: "The required setting must be boolean." });
    return;
  }
  await execute(
    `INSERT INTO settings (setting_key, setting_value) VALUES ('void_pin_required', ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    [req.body.required ? "true" : "false"],
  );
  res.json({
    status: "success",
    data: { required: req.body.required },
    message: "Void PIN requirement updated.",
  });
}

export async function changeVoidPin(req: Request, res: Response): Promise<void> {
  const { current_pin, new_pin } = req.body ?? {};
  if (
    typeof current_pin !== "string" ||
    typeof new_pin !== "string" ||
    !/^\d{4,6}$/.test(current_pin) ||
    !/^\d{4,6}$/.test(new_pin)
  ) {
    res.status(400).json({ status: "error", message: "PINs must contain 4 to 6 digits." });
    return;
  }
  const currentHash = await readSetting("void_pin_hash");
  if (currentHash && !(await bcrypt.compare(current_pin, currentHash))) {
    res.status(400).json({ status: "error", message: "Current PIN is incorrect." });
    return;
  }
  const hash = await bcrypt.hash(new_pin, 12);
  await execute(
    `INSERT INTO settings (setting_key, setting_value) VALUES ('void_pin_hash', ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    [hash],
  );
  res.json({ status: "success", data: null, message: "Void PIN changed successfully." });
}
