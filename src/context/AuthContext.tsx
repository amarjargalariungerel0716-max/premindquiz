import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, signInAnonymously, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  PRICING_PLANS,
  type PricingPlanId,
} from '../firebase';
import type { StudyPack } from '../types/premind';

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  freeCredits: number;
  paidCredits: number;
  totalGenerated: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PaymentRequestRecord {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  planId: PricingPlanId;
  planName: string;
  amountMnt: number;
  creditsToGrant: number;
  packId?: string;
  packTitle?: string;
  transferCode: string;
  payerPhone?: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

interface AuthContextValue {
  firebaseUser: User | null;
  account: UserAccount | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  isAdmin: boolean;
  remainingCredits: number;
  myPayments: PaymentRequestRecord[];
  approvedPackIds: Set<string>;
  pendingPackIds: Set<string>;
  adminPendingPayments: PaymentRequestRecord[];
  authModalOpen: boolean;
  pricingModalOpen: boolean;
  adminModalOpen: boolean;
  unlockingPack: StudyPack | null;
  setAuthModalOpen: (open: boolean) => void;
  setPricingModalOpen: (open: boolean) => void;
  setAdminModalOpen: (open: boolean) => void;
  setUnlockingPack: (pack: StudyPack | null) => void;
  signInWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  consumeOneCredit: () => Promise<void>;
  submitPaymentRequest: (params: {
    planId: PricingPlanId;
    transferCode: string;
    payerPhone?: string;
    note?: string;
    packId?: string;
    packTitle?: string;
  }) => Promise<void>;
  approvePaymentRequest: (req: PaymentRequestRecord, adminNote?: string) => Promise<void>;
  rejectPaymentRequest: (req: PaymentRequestRecord, adminNote?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const ORDER_PLAN_META: Record<
  'order_5500' | 'order_9500' | 'order_15000',
  { name: string; amountMnt: 5500 | 9500 | 15000 }
> = {
  order_5500: { name: 'Бэлэн бүтээл нээх (Цомхон)', amountMnt: 5500 },
  order_9500: { name: 'Бэлэн бүтээл нээх (Дэлгэрэнгүй)', amountMnt: 9500 },
  order_15000: { name: 'Бэлэн бүтээл нээх (Том / Номтой)', amountMnt: 15000 },
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [myPayments, setMyPayments] = useState<PaymentRequestRecord[]>([]);
  const [adminPendingPayments, setAdminPendingPayments] = useState<PaymentRequestRecord[]>([]);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pricingModalOpen, setPricingModalOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [unlockingPack, setUnlockingPack] = useState<StudyPack | null>(null);

  const isAdmin =
    !!firebaseUser &&
    firebaseUser.emailVerified === true &&
    firebaseUser.email === ADMIN_EMAIL;

  const ensureUserAccountDoc = useCallback(async (user: User) => {
    const userPath = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);
    const safeDisplayName = (user.displayName || user.email?.split('@')[0] || 'Хэрэглэгч').slice(
      0,
      120
    );
    const safeEmail = (user.email || `guest+${user.uid}@premindquiz.local`).slice(0, 254);
    const safePhoto = user.photoURL ? user.photoURL.slice(0, 500) : undefined;

    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(userRef);
        if (!snap.exists()) {
          const payload: Record<string, unknown> = {
            uid: user.uid,
            email: safeEmail,
            displayName: safeDisplayName,
            freeCredits: 1,
            paidCredits: 0,
            totalGenerated: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (safePhoto) {
            payload.photoURL = safePhoto;
          }
          tx.set(userRef, payload);
        } else {
          const existing = snap.data();
          // Migrate older accounts from the previous 3-free-credit offer to 1.
          if (typeof existing.freeCredits === 'number' && existing.freeCredits > 1) {
            tx.update(userRef, {
              freeCredits: 1,
              updatedAt: serverTimestamp(),
            });
          }
        }
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, userPath);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        try {
          await signInAnonymously(auth);
        } catch (error) {
          console.error('Anonymous sign-in failed:', error);
          setAuthError(
            'Зочны нэвтрэлт идэвхгүй байна. Google-ээр нэвтэрч үргэлжлүүлэх эсвэл Firebase Console → Authentication → Sign-in method хэсэгт Anonymous-ийг идэвхжүүлнэ үү.'
          );
          setAuthReady(true);
        }
        return;
      }
      const user = currentUser;
      setFirebaseUser(user);
      setAccount(null);
      try {
        await ensureUserAccountDoc(user);
        const accountSnapshot = await getDoc(doc(db, 'users', user.uid));
        if (accountSnapshot.exists()) {
          setAccount(accountSnapshot.data() as UserAccount);
        } else {
          console.error('Guest account document was not created.');
        }
      } catch (err) {
        console.error('Failed to bootstrap user profile:', err);
        setAuthError(
          'Хэрэглэгчийн эрхийн бүртгэл үүссэнгүй. Firebase Firestore Rules шинэчлэгдээгүй байж магадгүй.'
        );
      } finally {
        // Do not expose the app as ready until the guest account and free-credit balance are checked.
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, [ensureUserAccountDoc]);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const userPath = `users/${firebaseUser.uid}`;
    const userRef = doc(db, 'users', firebaseUser.uid);

    const unsub = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          setAccount(snap.data() as UserAccount);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, userPath);
      }
    );
    return () => unsub();
  }, [authReady, firebaseUser]);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const colPath = 'paymentRequests';
    const q = query(collection(db, colPath), where('userId', '==', firebaseUser.uid));

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => d.data() as PaymentRequestRecord);
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setMyPayments(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    );
    return () => unsub();
  }, [authReady, firebaseUser]);

  useEffect(() => {
    if (!authReady || !isAdmin) {
      setAdminPendingPayments([]);
      return;
    }
    const colPath = 'paymentRequests';
    const q = query(collection(db, colPath), where('status', '==', 'pending'));

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => d.data() as PaymentRequestRecord);
        list.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
        setAdminPendingPayments(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, colPath);
      }
    );
    return () => unsub();
  }, [authReady, isAdmin]);

  const approvedPackIds = useMemo(() => {
    const ids = new Set<string>();
    for (const p of myPayments) {
      if (p.status === 'approved' && p.packId) {
        ids.add(p.packId);
      }
    }
    return ids;
  }, [myPayments]);

  const pendingPackIds = useMemo(() => {
    const ids = new Set<string>();
    for (const p of myPayments) {
      if (p.status === 'pending' && p.packId) {
        ids.add(p.packId);
      }
    }
    return ids;
  }, [myPayments]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setIsSigningIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await ensureUserAccountDoc(result.user);
      setAuthError(null);
      setAuthModalOpen(false);
      return result.user;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.includes('popup-closed-by-user') && !msg.includes('cancelled-popup-request')) {
        setAuthError(
          'Google нэвтрэлт амжилтгүй боллоо. Popup цонхыг зөвшөөрөх эсвэл Firebase Authentication тохиргоог шалгана уу.'
        );
      }
      return null;
    } finally {
      setIsSigningIn(false);
    }
  }, [ensureUserAccountDoc]);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const consumeOneCredit = useCallback(async () => {
    if (!firebaseUser) {
      throw new Error('AUTH_REQUIRED');
    }
    const userPath = `users/${firebaseUser.uid}`;
    const userRef = doc(db, 'users', firebaseUser.uid);

    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(userRef);
        if (!snap.exists()) {
          throw new Error('ACCOUNT_NOT_FOUND');
        }
        const data = snap.data() as UserAccount;
        if (data.freeCredits > 0) {
          tx.update(userRef, {
            freeCredits: data.freeCredits - 1,
            paidCredits: data.paidCredits,
            totalGenerated: data.totalGenerated + 1,
            updatedAt: serverTimestamp(),
          });
        } else if (data.paidCredits > 0) {
          tx.update(userRef, {
            freeCredits: 0,
            paidCredits: data.paidCredits - 1,
            totalGenerated: data.totalGenerated + 1,
            updatedAt: serverTimestamp(),
          });
        } else {
          throw new Error('NO_CREDITS_LEFT');
        }
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'NO_CREDITS_LEFT') {
        throw err;
      }
      handleFirestoreError(err, OperationType.UPDATE, userPath);
    }
  }, [firebaseUser]);

  const submitPaymentRequest = useCallback(
    async ({
      planId,
      transferCode,
      payerPhone,
      note,
      packId,
      packTitle,
    }: {
      planId: PricingPlanId;
      transferCode: string;
      payerPhone?: string;
      note?: string;
      packId?: string;
      packTitle?: string;
    }) => {
      if (!firebaseUser) {
        throw new Error('AUTH_REQUIRED');
      }

      let planName = '';
      let amountMnt = 0;
      let creditsToGrant = 0;

      if (planId === 'order_5500' || planId === 'order_9500' || planId === 'order_15000') {
        planName = ORDER_PLAN_META[planId].name;
        amountMnt = ORDER_PLAN_META[planId].amountMnt;
        creditsToGrant = 0;
      } else {
        const plan = PRICING_PLANS.find((p) => p.id === planId);
        if (!plan) {
          throw new Error('INVALID_PLAN');
        }
        planName = plan.name;
        amountMnt = plan.amountMnt;
        creditsToGrant = plan.creditsToGrant;
      }

      const reqId = `pr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const docPath = `paymentRequests/${reqId}`;

      const cleanCode = transferCode.trim().slice(0, 40);
      if (cleanCode.length < 4) {
        throw new Error('INVALID_TRANSFER_CODE');
      }

      const payload: Record<string, unknown> = {
        id: reqId,
        userId: firebaseUser.uid,
        userEmail: (firebaseUser.email || `guest+${firebaseUser.uid}@premindquiz.local`).slice(0, 254),
        userName: (firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Зочин').slice(
          0,
          120
        ),
        planId,
        planName: planName.slice(0, 100),
        amountMnt,
        creditsToGrant,
        transferCode: cleanCode,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const cleanPackId = packId?.trim().slice(0, 128);
      if (cleanPackId && /^[a-zA-Z0-9_-]+$/.test(cleanPackId)) {
        payload.packId = cleanPackId;
      }
      const cleanPackTitle = packTitle?.trim().slice(0, 200);
      if (cleanPackTitle) {
        payload.packTitle = cleanPackTitle;
      }
      const cleanPhone = payerPhone?.trim().slice(0, 30);
      if (cleanPhone) {
        payload.payerPhone = cleanPhone;
      }
      const cleanNote = note?.trim().slice(0, 300);
      if (cleanNote) {
        payload.note = cleanNote;
      }

      try {
        await setDoc(doc(db, 'paymentRequests', reqId), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      }
    },
    [firebaseUser]
  );

  const approvePaymentRequest = useCallback(
    async (req: PaymentRequestRecord, adminNote = 'Данс шалгаж баталгаажуулав') => {
      if (!isAdmin) throw new Error('ADMIN_REQUIRED');
      const reqPath = `paymentRequests/${req.id}`;
      const reqRef = doc(db, 'paymentRequests', req.id);
      const userRef = doc(db, 'users', req.userId);

      try {
        await runTransaction(db, async (tx) => {
          const reqSnap = await tx.get(reqRef);
          if (!reqSnap.exists()) {
            throw new Error('RECORD_NOT_FOUND');
          }
          const reqData = reqSnap.data() as PaymentRequestRecord;
          if (reqData.status !== 'pending') {
            throw new Error('ALREADY_PROCESSED');
          }

          if (reqData.creditsToGrant > 0) {
            const userSnap = await tx.get(userRef);
            if (!userSnap.exists()) {
              throw new Error('USER_NOT_FOUND');
            }
            const userData = userSnap.data() as UserAccount;
            tx.update(userRef, {
              paidCredits: userData.paidCredits + reqData.creditsToGrant,
              updatedAt: serverTimestamp(),
            });
          }

          tx.update(reqRef, {
            status: 'approved',
            adminNote: adminNote.slice(0, 300),
            updatedAt: serverTimestamp(),
          });
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, reqPath);
      }
    },
    [isAdmin]
  );

  const rejectPaymentRequest = useCallback(
    async (req: PaymentRequestRecord, adminNote = 'Гүйлгээ олдсонгүй') => {
      if (!isAdmin) throw new Error('ADMIN_REQUIRED');
      const reqPath = `paymentRequests/${req.id}`;
      try {
        await updateDoc(doc(db, 'paymentRequests', req.id), {
          status: 'rejected',
          adminNote: adminNote.slice(0, 300),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, reqPath);
      }
    },
    [isAdmin]
  );

  const remainingCredits = (account?.freeCredits ?? 0) + (account?.paidCredits ?? 0);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        account,
        authReady,
        isSigningIn,
        authError,
        isAdmin,
        remainingCredits,
        myPayments,
        approvedPackIds,
        pendingPackIds,
        adminPendingPayments,
        authModalOpen,
        pricingModalOpen,
        adminModalOpen,
        unlockingPack,
        setAuthModalOpen,
        setPricingModalOpen,
        setAdminModalOpen,
        setUnlockingPack,
        signInWithGoogle,
        logout,
        consumeOneCredit,
        submitPaymentRequest,
        approvePaymentRequest,
        rejectPaymentRequest,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
