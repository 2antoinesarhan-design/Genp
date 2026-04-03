export type Plan = 'free' | 'basic' | 'pro' | 'business';

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  location?: string;
  plan: Plan;
  role?: 'admin' | 'user';
  status?: 'active' | 'suspended' | 'banned';
  createdAt: string;
}

export interface CVData {
  personalInfo: {
    fullName: string;
    email: string;
    phone: string;
    address: string;
    summary?: string;
    linkedin?: string;
    portfolio?: string;
    github?: string;
    twitter?: string;
    profilePhoto?: string;
    digitalProfileLink?: string;
  };
  education: Array<{
    school: string;
    degree: string;
    year: string;
    location?: string;
  }>;
  experience: Array<{
    company: string;
    position: string;
    duration: string;
    description: string;
    location?: string;
  }>;
  skills: string[];
  languages: string[];
  certifications: string[];
  projects?: Array<{
    name: string;
    description: string;
    link?: string;
  }>;
  references?: Array<{
    name: string;
    position: string;
    company: string;
    email: string;
    phone: string;
  }>;
  portfolio?: string;
}

export type DocumentType = 'cv' | 'cover-letter' | 'certificate' | 'proposal' | 'report' | 'contract';

export interface Document {
  id?: string;
  uid: string;
  type: DocumentType;
  title: string;
  country?: string;
  data: any; // Flexible for different document types
  createdAt: string;
}

export interface DigitalProfile {
  id?: string;
  uid: string;
  username: string;
  bio: string;
  location?: string;
  displayName?: string;
  photoURL?: string;
  coverImage?: string;
  workAddress?: string;
  workDetails?: string;
  skills?: string[];
  projects?: Array<{
    name: string;
    description: string;
    url?: string;
  }>;
  experience?: Array<{
    company: string;
    role: string;
    period: string;
    description?: string;
  }>;
  socialLinks: {
    linkedin?: string;
    github?: string;
    twitter?: string;
    instagram?: string;
    tiktok?: string;
    whatsapp?: string;
    email?: string;
    website?: string;
    youtube?: string;
  };
  theme: {
    primaryColor: string;
    backgroundColor: string;
    fontFamily: string;
    cardStyle?: 'minimal' | 'glass' | 'bold';
  };
  isPublic: boolean;
  isVerified?: boolean;
  createdAt: string;
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  price: number;
}

export interface Invoice {
  id?: string;
  uid: string;
  invoiceNumber: string;
  clientName: string;
  clientEmail: string;
  clientAddress?: string;
  clientDetails?: string;
  companyName?: string;
  companyAddress?: string;
  logoUrl?: string;
  items: InvoiceItem[];
  tax: number;
  discount: number;
  total: number;
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
  notes?: string;
  createdAt: string;
}

export type BarcodeFormat = 'CODE128' | 'CODE39' | 'EAN13' | 'UPCA' | 'ITF';
export type QRContentType = 
  | 'text' 
  | 'url' 
  | 'vcard' 
  | 'wifi' 
  | 'location' 
  | 'social' 
  | 'document' 
  | 'profile'
  | 'event';

export interface GeneratedCode {
  id?: string;
  uid: string;
  type: 'barcode' | 'qrcode';
  format?: BarcodeFormat;
  contentType?: QRContentType;
  content: string;
  label: string;
  dataUrl?: string;
  metadata?: any;
  createdAt: string;
}

export interface PaymentProof {
  id?: string;
  uid: string;
  userEmail: string;
  userName: string;
  amount?: number;
  plan?: Plan;
  screenshotUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt?: string;
}

export interface Usage {
  id?: string;
  uid: string;
  month: string; // YYYY-MM
  cvCount: number;
  invoiceCount: number;
  codeCount: number;
  profileCount: number;
  lastUpdated: string;
}
