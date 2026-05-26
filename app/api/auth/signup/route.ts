import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { users, organizations } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import bcryptjs from 'bcryptjs';
import { randomUUID } from 'crypto';
import * as jose from 'jose';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || 'super-secret-jwt-key');

// Signup schema validation
function validateSignupData(data: any) {
  const errors: Record<string, string> = {};

  if (!data.fullName || data.fullName.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters';
  }

  if (!data.pgName || data.pgName.trim().length < 2) {
    errors.pgName = 'PG/Hostel name must be at least 2 characters';
  }

  if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = 'Valid email is required';
  }

  if (!data.phone || !/^[0-9]{10}$/.test(data.phone.replace(/\D/g, ''))) {
    errors.phone = 'Valid 10-digit phone number is required';
  }

  if (!data.password || data.password.length < 8) {
    errors.password = 'Password must be at least 8 characters';
  }

  if (!data.confirmPassword || data.password !== data.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }

  // Password strength check
  if (!/[A-Z]/.test(data.password) || !/[0-9]/.test(data.password)) {
    errors.password = 'Password must contain uppercase letter and number';
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { fullName, pgName, email, phone, password, confirmPassword, numberOfRooms, pgAddress } = body;

    // Validate input
    const { isValid, errors } = validateSignupData({
      fullName,
      pgName,
      email,
      phone,
      password,
      confirmPassword,
    });

    if (!isValid) {
      return NextResponse.json({ errors }, { status: 400 });
    }

    // Check if email already exists
    const existingUser = await db.query.users.findFirst({
      where: eq(users.email, email.toLowerCase()),
    });

    if (existingUser) {
      return NextResponse.json(
        { errors: { email: 'Email already registered' } },
        { status: 409 }
      );
    }

    // Hash password
    const passwordHash = await bcryptjs.hash(password, 10);
    const userId = randomUUID();

    // Create user
    const newUser = await db.insert(users).values({
      id: userId,
      email: email.toLowerCase(),
      name: fullName,
      phone: phone.replace(/\D/g, ''),
      passwordHash,
      role: 'admin',
      authType: 'custom',
      pgName,
    }).returning();

    if (!newUser || newUser.length === 0) {
      return NextResponse.json(
        { error: 'Failed to create user' },
        { status: 500 }
      );
    }

    // Create organization
    const newOrg = await db.insert(organizations).values({
      id: randomUUID(),
      name: pgName,
      ownerId: userId,
      phone: phone.replace(/\D/g, ''),
      address: pgAddress || '',
      totalRooms: parseInt(numberOfRooms) || 0,
    }).returning();

    if (!newOrg || newOrg.length === 0) {
      return NextResponse.json(
        { error: 'Failed to create organization' },
        { status: 500 }
      );
    }

    // Update user with organization ID
    await db.update(users).set({
      organizationId: newOrg[0].id,
    }).where(eq(users.id, userId));

    // Create JWT token for session
    const token = await new jose.SignJWT({
      userId,
      email: newUser[0].email,
      name: newUser[0].name,
      role: 'admin',
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('7d')
      .sign(JWT_SECRET);

    // Create response
    const response = NextResponse.json(
      {
        success: true,
        user: {
          id: newUser[0].id,
          email: newUser[0].email,
          name: newUser[0].name,
          pgName: newUser[0].pgName,
        },
        token,
        redirectUrl: '/admin',
      },
      { status: 201 }
    );

    // Set token in cookie
    response.cookies.set({
      name: 'admin_token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'An error occurred during signup. Please try again.' },
      { status: 500 }
    );
  }
}
