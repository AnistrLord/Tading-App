import mongoose, { Schema, Document, Model } from "mongoose";

// Interface for User documents matching existing MongoDB structure
export interface IUser extends Document {
  email: string;
  passwordHash: string;
  fullName: string;
  mobile: string;
  gender?: string;
  maritalStatus?: string;
  monthlyIncome?: string;
  employmentType?: string;
  taxPayer?: string;
  dob?: string;
  address?: string;
  aadhaar?: string;
  pan?: string;
  bankName?: string;
  accountNumber?: string;
  ifsc?: string;
  createdAt: Date;
  role?: string; // "user" | "admin"
  status?: "pending" | "active" | "rejected" | "suspended";
  bulktrade?: boolean;
}

/** Market orders fill instantly; limit orders rest until the feed touches limitPrice. */
export type OrderType = "market" | "limit";

/**
 * Which way the feed has to move to reach a resting limit. Fixed when the order
 * is placed by comparing limitPrice against the price at that moment, so a limit
 * set below the market waits for a fall and one set above waits for a rise --
 * either way it fills when the price reaches the level the client asked for.
 */
export type TriggerSide = "at_or_above" | "at_or_below";

export type OrderStatus = "pending" | "open" | "closed" | "cancelled";

// Interface for simulated orders
export interface IOrder extends Document {
  userId: mongoose.Types.ObjectId;
  symbol: string;
  direction: "buy" | "sell";
  amount: number;
  entryPrice: number;
  units: number;
  closePrice?: number;
  pnl?: number;
  pnlAdjustment?: number;
  status: OrderStatus;
  orderType: OrderType;
  limitPrice?: number;
  triggerSide?: TriggerSide;
  placedBy?: "user" | "admin";
  createdAt: Date;
  filledAt?: Date;
  cancelledAt?: Date;
  closedAt?: Date;
  openFee?: number;
  closeFee?: number;
  /** Lot shown on the card when it shouldn't be derived from the margin. */
  lot?: number;
}

// Interface for wallet
export interface IWallet extends Document {
  userId: mongoose.Types.ObjectId;
  balance: number;
  currency: string;
  updatedAt: Date;
  /** Admin-set USD figure shown for `balance`; ignored once the balance moves off `usdOverrideFor`. */
  usdOverride?: number;
  usdOverrideFor?: number;
}

// Interface for notification updates
export interface INotification extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
}

export interface IPaymentRequest extends Document {
  userId: mongoose.Types.ObjectId;
  type: "deposit" | "withdrawal";
  amount: number;
  status: "pending" | "approved" | "rejected";
  screenshotImage?: Buffer;
  screenshotMimeType?: string;
  hasScreenshot?: boolean;
  utr?: string;
  payoutMethod?: "upi" | "bank";
  payoutDetails?: string;
  adminNote?: string;
  adminhide?: boolean;
  reviewedBy?: mongoose.Types.ObjectId;
  reviewedAt?: Date;
  fundsLocked?: boolean;
  source?: "client" | "admin";
  createdAt: Date;
  updatedAt: Date;
}

// User Schema
const UserSchema = new Schema<IUser>({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  fullName: { type: String, required: true },
  mobile: { type: String, required: true },
  gender: { type: String },
  maritalStatus: { type: String },
  monthlyIncome: { type: String },
  employmentType: { type: String },
  taxPayer: { type: String },
  dob: { type: String },
  address: { type: String },
  aadhaar: { type: String },
  pan: { type: String },
  bankName: { type: String },
  accountNumber: { type: String },
  ifsc: { type: String },
  createdAt: { type: Date, default: Date.now },
  role: { type: String, default: "user" },
  status: {
    type: String,
    enum: ["pending", "active", "rejected", "suspended"],
    default: "pending",
  },
  bulktrade: { type: Boolean, default: false },
});

// Order Schema
const OrderSchema = new Schema<IOrder>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  symbol: { type: String, required: true },
  direction: { type: String, enum: ["buy", "sell"], required: true },
  amount: { type: Number, required: true },
  entryPrice: { type: Number, required: true },
  units: { type: Number, required: true },
  closePrice: { type: Number },
  pnl: { type: Number, default: 0 },
  pnlAdjustment: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ["pending", "open", "closed", "cancelled"],
    default: "open",
    index: true,
  },
  orderType: { type: String, enum: ["market", "limit"], default: "market" },
  limitPrice: { type: Number },
  triggerSide: { type: String, enum: ["at_or_above", "at_or_below"] },
  placedBy: { type: String, enum: ["user", "admin"], default: "user" },
  createdAt: { type: Date, default: Date.now, index: true },
  filledAt: { type: Date },
  cancelledAt: { type: Date },
  closedAt: { type: Date },
  openFee: { type: Number, default: 0 },
  closeFee: { type: Number, default: 0 },
  lot: { type: Number },
});

// Wallet Schema
const WalletSchema = new Schema<IWallet>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  balance: { type: Number, default: 0 },
  currency: { type: String, default: "INR" },
  updatedAt: { type: Date, default: Date.now },
  usdOverride: { type: Number },
  usdOverrideFor: { type: Number },
});

// Notification Schema
const NotificationSchema = new Schema<INotification>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

const PaymentRequestSchema = new Schema<IPaymentRequest>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  type: { type: String, enum: ["deposit", "withdrawal"], required: true },
  amount: { type: Number, required: true },
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
    index: true,
  },
  screenshotImage: { type: Buffer },
  screenshotMimeType: { type: String },
  hasScreenshot: { type: Boolean, default: false },
  utr: { type: String },
  payoutMethod: { type: String, enum: ["upi", "bank"] },
  payoutDetails: { type: String },
  adminNote: { type: String },
  adminhide: { type: Boolean, default: false },
  reviewedBy: { type: Schema.Types.ObjectId, ref: "User" },
  reviewedAt: { type: Date },
  fundsLocked: { type: Boolean, default: false },
  source: { type: String, enum: ["client", "admin"], default: "client" },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

export interface ICompanyProfile extends Document {
  email: string;
  password: string;
  accountHolderName: string;
  bankName: string;
  accountNumber: string;
  ifsc: string;
  upiId: string;
  qrImage?: Buffer;
  qrMimeType?: string;
  updatedAt: Date;
}

const CompanyProfileSchema = new Schema<ICompanyProfile>({
  email: { type: String, default: "" },
  password: { type: String, default: "" },
  accountHolderName: { type: String, default: "" },
  bankName: { type: String, default: "" },
  accountNumber: { type: String, default: "" },
  ifsc: { type: String, default: "" },
  upiId: { type: String, default: "" },
  qrImage: { type: Buffer },
  qrMimeType: { type: String },
  updatedAt: { type: Date, default: Date.now },
});

export interface ISupportReply {
  author: "admin" | "user";
  body: string;
  createdAt: Date;
}

export interface ISupportTicket extends Document {
  userId: mongoose.Types.ObjectId;
  subject: string;
  message: string;
  status: "open" | "closed";
  replies: ISupportReply[];
  createdAt: Date;
  closedAt?: Date;
}

const SupportReplySchema = new Schema<ISupportReply>(
  {
    author: { type: String, enum: ["admin", "user"], required: true },
    body: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const SupportTicketSchema = new Schema<ISupportTicket>({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
  subject: { type: String, required: true },
  message: { type: String, required: true },
  status: { type: String, enum: ["open", "closed"], default: "open", index: true },
  replies: { type: [SupportReplySchema], default: [] },
  createdAt: { type: Date, default: Date.now },
  closedAt: { type: Date },
});

// The limit-order engine sweeps resting orders by status + symbol on every tick.
OrderSchema.index({ status: 1, symbol: 1 });

// Cache or build models to prevent duplicate compilation in Next.js development server
export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>("User", UserSchema, "users");
export const Order: Model<IOrder> = mongoose.models.Order || mongoose.model<IOrder>("Order", OrderSchema);
export const Wallet: Model<IWallet> = mongoose.models.Wallet || mongoose.model<IWallet>("Wallet", WalletSchema);
export const Notification: Model<INotification> = mongoose.models.Notification || mongoose.model<INotification>("Notification", NotificationSchema);
export const PaymentRequest: Model<IPaymentRequest> =
  mongoose.models.PaymentRequest ||
  mongoose.model<IPaymentRequest>("PaymentRequest", PaymentRequestSchema);
export const CompanyProfile: Model<ICompanyProfile> =
  mongoose.models.CompanyProfile ||
  mongoose.model<ICompanyProfile>("CompanyProfile", CompanyProfileSchema);
export const SupportTicket: Model<ISupportTicket> =
  mongoose.models.SupportTicket ||
  mongoose.model<ISupportTicket>("SupportTicket", SupportTicketSchema);

// Public contact-form submissions from the marketing site (no account required).
export interface IContactMessage extends Document {
  name: string;
  email: string;
  phone?: string;
  topic: string;
  message: string;
  status: "new" | "read";
  createdAt: Date;
}

const ContactMessageSchema = new Schema<IContactMessage>({
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String },
  topic: { type: String, required: true },
  message: { type: String, required: true },
  status: { type: String, enum: ["new", "read"], default: "new", index: true },
  createdAt: { type: Date, default: Date.now, index: true },
});

export const ContactMessage: Model<IContactMessage> =
  mongoose.models.ContactMessage ||
  mongoose.model<IContactMessage>("ContactMessage", ContactMessageSchema);
