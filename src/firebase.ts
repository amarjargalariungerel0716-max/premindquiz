import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const ADMIN_EMAIL = 'amarjargalariungerel0716@gmail.com';

export const CONTACT_AND_PAYMENT_INFO = {
  bankAccount: '5743005496',
  phone: '94705304',
  facebook: 'Premindquiz',
  instagram: 'doit_alone_summerr',
} as const;

export type PricingPlanId =
  | 'mini_5500'
  | 'standard_9500'
  | 'pro_15000'
  | 'order_5500'
  | 'order_9500'
  | 'order_15000';

export interface PricingPlan {
  id: PricingPlanId;
  name: string;
  amountMnt: number;
  creditsToGrant: number;
  badge: string;
  desc: string;
  features: string[];
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'mini_5500',
    name: 'Жижиг багц',
    amountMnt: 5500,
    creditsToGrant: 5,
    badge: 'Эхлэл',
    desc: 'Шалгалт эсвэл ганц сэдэв хурдан давтахад тохиромжтой.',
    features: [
      'Нэгж бүтээл эсвэл 5 эрхийн багц',
      'Цомхон үзүүлэн + Флэшкарт + 6 сорил',
      'Бүтээл бэлэн болсны дараа төлнө',
    ],
  },
  {
    id: 'standard_9500',
    name: 'Стандарт багц',
    amountMnt: 9500,
    creditsToGrant: 12,
    badge: 'Хамгийн түгээмэл',
    desc: 'Анги болон олон хичээл дээр тогтмол бэлдэх сурагч, багшид.',
    features: [
      'Дэлгэрэнгүй 7–8 слайд үзүүлэн + 8–10 сорил',
      'Бөөнөөр авбал 12 эрхийн багц',
      'HTML таталт ба том дэлгэцийн үзүүлэн',
    ],
  },
  {
    id: 'pro_15000',
    name: 'Том / Иж бүрэн багц',
    amountMnt: 15000,
    creditsToGrant: 25,
    badge: 'Их хэмжээ',
    desc: 'БШУЯ номын бүлэг, том PDF ном болон олон ангийн материалд.',
    features: [
      'Сурах бичгийн бүлэг / PDF-ээр иж бүрэн багц',
      'Бөөнөөр авбал 25 эрхийн багц',
      'Багшийн чиглүүлэг ба бүх төрлийн сорил',
    ],
  },
];

export function calculateOrderPricing(params: {
  slidesCount: number;
  questionsCount: number;
  hasBook: boolean;
}): {
  planId: 'order_5500' | 'order_9500' | 'order_15000';
  amountMnt: 5500 | 9500 | 15000;
  sizeLabel: string;
} {
  if (params.hasBook || params.questionsCount >= 10 || params.slidesCount >= 8) {
    return {
      planId: 'order_15000',
      amountMnt: 15000,
      sizeLabel: 'Иж бүрэн / Сурах бичигтэй том бүтээл',
    };
  }
  if (params.slidesCount >= 7 || params.questionsCount >= 8) {
    return {
      planId: 'order_9500',
      amountMnt: 9500,
      sizeLabel: 'Дэлгэрэнгүй үзүүлэн ба сорил',
    };
  }
  return {
    planId: 'order_5500',
    amountMnt: 5500,
    sizeLabel: 'Цомхон хичээлийн бүтээл',
  };
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
