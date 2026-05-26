import { NextResponse } from 'next/server';
import { requireAdmin, requireStudent, getUserRole } from '@/lib/auth';
import fs from 'fs';
import path from 'path';

const configPath = path.join(process.cwd(), 'lib/db/payment-config.json');

function readConfig() {
  try {
    if (!fs.existsSync(configPath)) {
      return {
        upiId: 'pgable@upi',
        payeeName: 'PGable PG Management System',
        instructions: 'Scan the QR code using any UPI app (GPay, PhonePe, Paytm, etc.), verify the Payee Name, make the payment, and copy the 12-digit UTR / Transaction ID. Then fill in the details below and upload the payment screenshot.'
      };
    }
    const data = fs.readFileSync(configPath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading payment config:', error);
    return {
      upiId: 'pgable@upi',
      payeeName: 'PGable PG Management System',
      instructions: 'Scan the QR code using any UPI app (GPay, PhonePe, Paytm, etc.), verify the Payee Name, make the payment, and copy the 12-digit UTR / Transaction ID. Then fill in the details below and upload the payment screenshot.'
    };
  }
}

// GET /api/admin/payment-config — Fetch config (accessible by admin and student)
export async function GET(req: Request) {
  const config = readConfig();
  return NextResponse.json(config);
}

// POST /api/admin/payment-config — Update config (admin only)
export async function POST(req: Request) {
  const role = await getUserRole();
  if (process.env.NODE_ENV !== 'development' && role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const { upiId, payeeName, instructions } = await req.json();

    if (!upiId || !payeeName || !instructions) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const newConfig = {
      upiId: upiId.trim(),
      payeeName: payeeName.trim(),
      instructions: instructions.trim()
    };

    fs.writeFileSync(configPath, JSON.stringify(newConfig, null, 2), 'utf8');

    return NextResponse.json({ success: true, config: newConfig });
  } catch (error) {
    console.error('Error writing payment config:', error);
    return NextResponse.json({ error: 'Failed to save config' }, { status: 500 });
  }
}
