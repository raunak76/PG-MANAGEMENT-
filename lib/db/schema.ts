import { pgTable, uuid, text, boolean, timestamp, integer, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ─── Enums ────────────────────────────────────────────────────────────────────

export const userRoleEnum = pgEnum('user_role', ['admin', 'student']);

export const roomTypeEnum = pgEnum('room_type', ['single', 'double', 'triple']);

export const roomStatusEnum = pgEnum('room_status', ['available', 'occupied', 'partially_occupied', 'full', 'maintenance']);


export const paymentTypeEnum = pgEnum('payment_type', ['rent', 'mess', 'deposit', 'other']);

export const paymentStatusEnum = pgEnum('payment_status', ['paid', 'pending', 'overdue', 'approved', 'rejected']);

export const complaintCategoryEnum = pgEnum('complaint_category', [
  'maintenance',
  'food',
  'security',
  'other',
]);

export const studentStatusEnum = pgEnum('student_status', ['active', 'inactive', 'removed']);

export const complaintStatusEnum = pgEnum('complaint_status', [
  'open',
  'in_progress',
  'resolved',
]);

export const complaintPriorityEnum = pgEnum('complaint_priority', ['low', 'medium', 'high']);

export const dayOfWeekEnum = pgEnum('day_of_week', [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
]);

export const mealTypeEnum = pgEnum('meal_type', ['breakfast', 'lunch', 'dinner']);

export const broadcastPriorityEnum = pgEnum('broadcast_priority', ['normal', 'important', 'emergency']);

export const subscriptionStatusEnum = pgEnum('subscription_status', ['trial', 'active', 'expired', 'canceled', 'pending']);

// ─── Tables ───────────────────────────────────────────────────────────────────

export const users = pgTable('users', {
  id: text('id').primaryKey(), // Clerk userId or custom UUID for custom signups
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: userRoleEnum('role').notNull().default('admin'),
  avatarUrl: text('avatar_url'),
  pgName: text('pg_name'),
  pgLogoUrl: text('pg_logo_url'),
  phone: text('phone'),
  passwordHash: text('password_hash'), // For custom auth (signup flow)
  organizationId: uuid('organization_id'),
  authType: text('auth_type').notNull().default('clerk'), // 'clerk' or 'custom'
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const organizations = pgTable('organizations', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  ownerId: text('owner_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  address: text('address'),
  city: text('city'),
  state: text('state'),
  pincode: text('pincode'),
  phone: text('phone'),
  totalRooms: integer('total_rooms').notNull().default(0),
  description: text('description'),
  logoUrl: text('logo_url'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const rooms = pgTable('rooms', {
  id: uuid('id').primaryKey().defaultRandom(),
  roomNumber: text('room_number').notNull().unique(),
  floor: integer('floor').notNull().default(1),
  type: roomTypeEnum('type').notNull().default('single'),
  ac: boolean('ac').notNull().default(false),
  rentAmount: integer('rent_amount').notNull(),
  status: roomStatusEnum('status').notNull().default('available'),
  description: text('description'),
  amenities: text('amenities').array(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const students = pgTable('students', {
  id: uuid('id').primaryKey().defaultRandom(),
  studentId: text('student_id').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: text('name').notNull(),
  email: text('email'),
  phone: text('phone'),
  address: text('address'),
  emergencyContact: text('emergency_contact'),
  emergencyPhone: text('emergency_phone'),
  roomId: uuid('room_id').references(() => rooms.id, { onDelete: 'set null' }),
  aadharNumber: text('aadhar_number'),
  roomNumber: text('room_number'),
  roomType: text('room_type'),
  acType: text('ac_type'),
  status: studentStatusEnum('status').notNull().default('active'),
  removedAt: timestamp('removed_at'),
  removalReason: text('removal_reason'),
  avatarUrl: text('avatar_url'),
  leavingDate: timestamp('leaving_date'),
  checkInDate: timestamp('check_in_date').defaultNow(),
  checkOutDate: timestamp('check_out_date'),
  joinedAt: timestamp('joined_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  // Additions for operational features
  bed: text('bed'),
  securityDepositAmount: integer('security_deposit_amount').notNull().default(0),
  refundableAmount: integer('refundable_amount').notNull().default(0),
  depositDeductions: integer('deposit_deductions').notNull().default(0),
  depositStatus: text('deposit_status').notNull().default('unpaid'), // unpaid, paid, refunded
  refundStatus: text('refund_status').notNull().default('none'), // none, pending, refunded
  parentName: text('parent_name'),
  parentPhone: text('parent_phone'),
  adminId: text('admin_id').references(() => users.id, { onDelete: 'cascade' }),
});

export const payments = pgTable('payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  roomId: uuid('room_id').references(() => rooms.id, { onDelete: 'set null' }),
  amount: integer('amount').notNull(),
  type: paymentTypeEnum('type').notNull().default('rent'),
  status: paymentStatusEnum('status').notNull().default('pending'),
  month: text('month'),
  paymentMethod: text('payment_method'),
  utrNumber: text('utr_number'),
  screenshotUrl: text('screenshot_url'),
  adminNote: text('admin_note'),
  dueDate: timestamp('due_date'),
  paidDate: timestamp('paid_date'),
  receiptNumber: text('receipt_number'),
  notes: text('notes'),
  penaltyAmount: integer('penalty_amount').notNull().default(0),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const complaints = pgTable('complaints', {
  id: uuid('id').primaryKey().defaultRandom(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description').notNull(),
  category: complaintCategoryEnum('category').notNull().default('other'),
  status: complaintStatusEnum('status').notNull().default('open'),
  priority: complaintPriorityEnum('priority').notNull().default('low'),
  adminResponse: text('admin_response'),
  resolvedAt: timestamp('resolved_at'),
  maintenanceType: text('maintenance_type'), // electrician, plumbing, cleaning, repairs
  assignedTo: text('assigned_to'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const messSchedule = pgTable('mess_schedule', {
  id: uuid('id').primaryKey().defaultRandom(),
  day: text('day').notNull().unique(), // monday, tuesday, etc.
  breakfast: text('breakfast').notNull().default(''),
  lunch: text('lunch').notNull().default(''),
  dinner: text('dinner').notNull().default(''),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const broadcasts = pgTable('broadcasts', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  priority: broadcastPriorityEnum('priority').notNull().default('normal'),
  createdBy: text('created_by'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
  expiresAt: timestamp('expires_at'),
  isActive: boolean('is_active').notNull().default(true),
  isPinned: boolean('is_pinned').notNull().default(false),
  fineAmount: integer('fine_amount').notNull().default(0),
});

export const broadcastReads = pgTable('broadcast_reads', {
  id: uuid('id').primaryKey().defaultRandom(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  broadcastId: uuid('broadcast_id')
    .notNull()
    .references(() => broadcasts.id, { onDelete: 'cascade' }),
  readAt: timestamp('read_at').notNull().defaultNow(),
});

export const expenses = pgTable('expenses', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  category: text('category').notNull(), // electricity, wifi, grocery, salary, maintenance, gas, other
  amount: integer('amount').notNull(),
  date: timestamp('date').notNull().defaultNow(),
  notes: text('notes'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const visitors = pgTable('visitors', {
  id: uuid('id').primaryKey().defaultRandom(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  visitorName: text('visitor_name').notNull(),
  phone: text('phone').notNull(),
  relation: text('relation').notNull(),
  entryTime: timestamp('entry_time').notNull(),
  exitTime: timestamp('exit_time').notNull(),
  status: text('status').notNull().default('pending'), // pending, approved, rejected
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const roomTransfers = pgTable('room_transfers', {
  id: uuid('id').primaryKey().defaultRandom(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  fromRoomId: uuid('from_room_id').references(() => rooms.id, { onDelete: 'set null' }),
  fromBed: text('from_bed'),
  toRoomId: uuid('to_room_id').references(() => rooms.id, { onDelete: 'set null' }),
  toBed: text('to_bed'),
  transferDate: timestamp('transfer_date').notNull().defaultNow(),
  reason: text('reason'),
});

export const messFeedback = pgTable('mess_feedback', {
  id: uuid('id').primaryKey().defaultRandom(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  mealType: text('meal_type').notNull(), // breakfast, lunch, dinner
  rating: integer('rating').notNull(), // 1 to 5
  feedbackText: text('feedback_text'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const plans = pgTable('plans', {
  id: text('id').primaryKey(), // starter, pro, premium
  name: text('name').notNull(),
  price: integer('price').notNull(), // Monthly price in INR (e.g. 299, 499, 699)
  description: text('description').notNull(),
  features: text('features').array().notNull(),
  maxStudents: integer('max_students').notNull(), // 25 for starter, -1 for unlimited
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const subscriptions = pgTable('subscriptions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  planId: text('plan_id').notNull().references(() => plans.id),
  status: subscriptionStatusEnum('status').notNull().default('trial'),
  startDate: timestamp('start_date').notNull().defaultNow(),
  endDate: timestamp('end_date').notNull(),
  trialEndsAt: timestamp('trial_ends_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const invoices = pgTable('invoices', {
  id: uuid('id').primaryKey().defaultRandom(),
  subscriptionId: uuid('subscription_id').notNull().references(() => subscriptions.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  amount: integer('amount').notNull(),
  status: text('status').notNull().default('paid'), // paid, pending, failed
  paymentMethod: text('payment_method').notNull().default('UPI'), // UPI, Card, Netbanking
  paymentId: text('payment_id'), // Razorpay payment ID
  targetPlanId: text('target_plan_id'), // target plan (starter, pro, premium)
  billingPeriodStart: timestamp('billing_period_start').notNull(),
  billingPeriodEnd: timestamp('billing_period_end').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const billingHistory = pgTable('billing_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  amount: integer('amount').notNull(),
  planId: text('plan_id').notNull(),
  status: text('status').notNull(), // success, failed, pending
  transactionId: text('transaction_id'), // Razorpay order/payment id
  description: text('description').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// ─── Relations ─────────────────────────────────────────────────────────────────

export const usersRelations = relations(users, ({ many, one }) => ({
  subscriptions: many(subscriptions),
  invoices: many(invoices),
  billingHistories: many(billingHistory),
  students: many(students),
  organization: one(organizations, {
    fields: [users.organizationId],
    references: [organizations.id],
  }),
  ownedOrganizations: many(organizations),
}));

export const organizationsRelations = relations(organizations, ({ one, many }) => ({
  owner: one(users, {
    fields: [organizations.ownerId],
    references: [users.id],
  }),
  members: many(users),
}));

export const plansRelations = relations(plans, ({ many }) => ({
  subscriptions: many(subscriptions),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one, many }) => ({
  user: one(users, {
    fields: [subscriptions.userId],
    references: [users.id],
  }),
  plan: one(plans, {
    fields: [subscriptions.planId],
    references: [plans.id],
  }),
  invoices: many(invoices),
}));

export const invoicesRelations = relations(invoices, ({ one }) => ({
  subscription: one(subscriptions, {
    fields: [invoices.subscriptionId],
    references: [subscriptions.id],
  }),
  user: one(users, {
    fields: [invoices.userId],
    references: [users.id],
  }),
}));

export const billingHistoryRelations = relations(billingHistory, ({ one }) => ({
  user: one(users, {
    fields: [billingHistory.userId],
    references: [users.id],
  }),
}));

export const studentsRelations = relations(students, ({ one, many }) => ({
  room: one(rooms, {
    fields: [students.roomId],
    references: [rooms.id],
  }),
  admin: one(users, {
    fields: [students.adminId],
    references: [users.id],
  }),
  payments: many(payments),
  complaints: many(complaints),
  broadcastReads: many(broadcastReads),
  visitors: many(visitors),
  roomTransfers: many(roomTransfers),
  messFeedback: many(messFeedback),
}));

export const roomsRelations = relations(rooms, ({ many }) => ({
  students: many(students),
  payments: many(payments),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  student: one(students, {
    fields: [payments.studentId],
    references: [students.id],
  }),
  room: one(rooms, {
    fields: [payments.roomId],
    references: [rooms.id],
  }),
}));

export const complaintsRelations = relations(complaints, ({ one }) => ({
  student: one(students, {
    fields: [complaints.studentId],
    references: [students.id],
  }),
}));

export const broadcastsRelations = relations(broadcasts, ({ many }) => ({
  reads: many(broadcastReads),
}));

export const broadcastReadsRelations = relations(broadcastReads, ({ one }) => ({
  student: one(students, {
    fields: [broadcastReads.studentId],
    references: [students.id],
  }),
  broadcast: one(broadcasts, {
    fields: [broadcastReads.broadcastId],
    references: [broadcasts.id],
  }),
}));

export const visitorsRelations = relations(visitors, ({ one }) => ({
  student: one(students, {
    fields: [visitors.studentId],
    references: [students.id],
  }),
}));

export const roomTransfersRelations = relations(roomTransfers, ({ one }) => ({
  student: one(students, {
    fields: [roomTransfers.studentId],
    references: [students.id],
  }),
  fromRoom: one(rooms, {
    fields: [roomTransfers.fromRoomId],
    references: [rooms.id],
  }),
  toRoom: one(rooms, {
    fields: [roomTransfers.toRoomId],
    references: [rooms.id],
  }),
}));

export const messFeedbackRelations = relations(messFeedback, ({ one }) => ({
  student: one(students, {
    fields: [messFeedback.studentId],
    references: [students.id],
  }),
}));

export const paymentRequests = pgTable('payment_requests', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  subscriptionId: uuid('subscription_id').notNull().references(() => subscriptions.id, { onDelete: 'cascade' }),
  planId: text('plan_id').notNull().references(() => plans.id),
  amount: integer('amount').notNull(),
  paymentMethod: text('payment_method').notNull().default('UPI'), // UPI, Card, Netbanking
  utrNumber: text('utr_number').notNull(),
  screenshotUrl: text('screenshot_url'),
  status: text('status').notNull().default('pending'), // pending, approved, rejected
  rejectionReason: text('rejection_reason'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const transactionProofs = pgTable('transaction_proofs', {
  id: uuid('id').primaryKey().defaultRandom(),
  paymentRequestId: uuid('payment_request_id').notNull().references(() => paymentRequests.id, { onDelete: 'cascade' }),
  fileUrl: text('file_url').notNull(),
  fileType: text('file_type').notNull(), // jpg, png, pdf
  uploadedAt: timestamp('uploaded_at').notNull().defaultNow(),
});

export const paymentRequestsRelations = relations(paymentRequests, ({ one, many }) => ({
  user: one(users, {
    fields: [paymentRequests.userId],
    references: [users.id],
  }),
  subscription: one(subscriptions, {
    fields: [paymentRequests.subscriptionId],
    references: [subscriptions.id],
  }),
  plan: one(plans, {
    fields: [paymentRequests.planId],
    references: [plans.id],
  }),
  proofs: many(transactionProofs),
}));

export const transactionProofsRelations = relations(transactionProofs, ({ one }) => ({
  paymentRequest: one(paymentRequests, {
    fields: [transactionProofs.paymentRequestId],
    references: [paymentRequests.id],
  }),
}));

export const gatePasses = pgTable('gate_passes', {
  id: uuid('id').primaryKey().defaultRandom(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  type: text('type').notNull(), // outing, night-out
  reason: text('reason').notNull(),
  leaveTime: timestamp('leave_time').notNull(),
  returnTime: timestamp('return_time').notNull(),
  status: text('status').notNull().default('pending'), // pending, approved, rejected
  adminNote: text('admin_note'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const staff = pgTable('staff', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  role: text('role').notNull(), // manager, warden, accountant
  status: text('status').notNull().default('invited'), // active, invited
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const studentNotifications = pgTable('student_notifications', {
  id: uuid('id').primaryKey().defaultRandom(),
  studentId: uuid('student_id')
    .notNull()
    .references(() => students.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: text('type').notNull().default('general'), // rent_due, overdue, etc.
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const gatePassesRelations = relations(gatePasses, ({ one }) => ({
  student: one(students, {
    fields: [gatePasses.studentId],
    references: [students.id],
  }),
}));

export const studentNotificationsRelations = relations(studentNotifications, ({ one }) => ({
  student: one(students, {
    fields: [studentNotifications.studentId],
    references: [students.id],
  }),
}));

// ─── Type Exports ─────────────────────────────────────────────────────────────

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Room = typeof rooms.$inferSelect;
export type NewRoom = typeof rooms.$inferInsert;
export type Student = typeof students.$inferSelect;
export type NewStudent = typeof students.$inferInsert;
export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
export type Complaint = typeof complaints.$inferSelect;
export type NewComplaint = typeof complaints.$inferInsert;
export type MessSchedule = typeof messSchedule.$inferSelect;
export type NewMessSchedule = typeof messSchedule.$inferInsert;
export type Broadcast = typeof broadcasts.$inferSelect;
export type NewBroadcast = typeof broadcasts.$inferInsert;
export type BroadcastRead = typeof broadcastReads.$inferSelect;
export type NewBroadcastRead = typeof broadcastReads.$inferInsert;
export type Visitor = typeof visitors.$inferSelect;
export type NewVisitor = typeof visitors.$inferInsert;
export type RoomTransfer = typeof roomTransfers.$inferSelect;
export type NewRoomTransfer = typeof roomTransfers.$inferInsert;
export type MessFeedback = typeof messFeedback.$inferSelect;
export type NewMessFeedback = typeof messFeedback.$inferInsert;

export type Plan = typeof plans.$inferSelect;
export type NewPlan = typeof plans.$inferInsert;
export type Subscription = typeof subscriptions.$inferSelect;
export type NewSubscription = typeof subscriptions.$inferInsert;
export type Invoice = typeof invoices.$inferSelect;
export type NewInvoice = typeof invoices.$inferInsert;
export type BillingHistory = typeof billingHistory.$inferSelect;
export type NewBillingHistory = typeof billingHistory.$inferInsert;
export type PaymentRequest = typeof paymentRequests.$inferSelect;
export type NewPaymentRequest = typeof paymentRequests.$inferInsert;
export type TransactionProof = typeof transactionProofs.$inferSelect;
export type NewTransactionProof = typeof transactionProofs.$inferInsert;

export type GatePass = typeof gatePasses.$inferSelect;
export type NewGatePass = typeof gatePasses.$inferInsert;
export type Staff = typeof staff.$inferSelect;
export type NewStaff = typeof staff.$inferInsert;
export type StudentNotification = typeof studentNotifications.$inferSelect;
export type NewStudentNotification = typeof studentNotifications.$inferInsert;
