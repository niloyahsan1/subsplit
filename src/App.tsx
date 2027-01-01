import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { AlertCircle, History, LayoutGrid, Loader2, Plus, RefreshCw, X } from 'lucide-react';
import { auth, isFirebaseConfigured, missingFirebaseEnvVars } from './firebase';
import type { AppSettings, AppState, PaymentMethodTag, Subscription } from './types';
import { advanceBillingDate, getTodayIso } from './utils/dates';
import {
  clearAllUserHistory,
  deleteSubscriptionDoc,
  formatFirebaseError,
  replaceAllUserData,
  saveSubscriptionDoc,
  saveUserSettings,
  subscribeToUserSettings,
  subscribeToUserSubscriptions,
} from './utils/firestore';
import { calculateDashboardStats, type SubscriptionSummary } from './utils/math';
import { decodeShareHash } from './utils/shareLink';
import {
  THEME_KEY,
  archiveCurrentCycle,
  clearLegacyLocalCache,
  createDefaultSettings,
  createSeedState,
} from './utils/storage';
import { AuthGate, type AuthMode } from './components/AuthGate';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DashboardKpis } from './components/DashboardSummary';
import { Header } from './components/Header';
import { HistoryView } from './components/HistoryView';
import { ReadOnlyShareView } from './components/ReadOnlyShareView';
import { SettingsModal } from './components/SettingsModal';
import { SubscriptionCard } from './components/SubscriptionCard';
import { SubscriptionModal } from './components/SubscriptionModal';
import { Toast, type ToastMessage } from './components/Toast';

type ViewTab = 'subscriptions' | 'history';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isFirebaseConfigured);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(() => createDefaultSettings());
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const [shareSnapshot, setShareSnapshot] = useState(() =>
    typeof window !== 'undefined' ? decodeShareHash(window.location.hash) : null
  );
  const [activeTab, setActiveTab] = useState<ViewTab>('subscriptions');

  const [subModalOpen, setSubModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void | Promise<void>;
  } | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const settingsDebounceRef = useRef<number | null>(null);
  const pendingSettingsWriteRef = useRef(0);
  const settingsRef = useRef<AppSettings>(settings);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  // Apply dark/light theme class to <html> and keep theme preference only (to avoid FOUC)
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#09090b');
    } else {
      root.classList.remove('dark');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#f8fafc');
    }
    try {
      localStorage.setItem(THEME_KEY, settings.theme);
    } catch {
      // Ignore
    }
  }, [settings.theme]);

  // Listen to hash changes for #view=... read-only share links
  useEffect(() => {
    function onHashChange() {
      setShareSnapshot(decodeShareHash(window.location.hash));
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Listen to Firebase auth state
  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(
      auth,
      (nextUser) => {
        setUser(nextUser);
        setAuthLoading(false);
        setAuthError('');

        if (nextUser) {
          // Remove stale localStorage subscription cache so cloud data is the single source of truth
          clearLegacyLocalCache();
        } else {
          if (settingsDebounceRef.current) {
            window.clearTimeout(settingsDebounceRef.current);
            settingsDebounceRef.current = null;
          }
          setSubscriptions([]);
          setSettings((prev) => ({ ...createDefaultSettings(), theme: prev.theme }));
          setDataLoading(false);
          setSyncError(null);
          setSubModalOpen(false);
          setEditingSub(null);
          setSettingsOpen(false);
          setConfirmState(null);
        }
      },
      (error) => {
        setAuthError(formatFirebaseError(error, 'Failed to verify authentication state.'));
        setAuthLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Real-time Firestore listeners for the authenticated user
  useEffect(() => {
    if (!user) return;

    setDataLoading(true);
    setSyncError(null);

    const unsubscribeSubs = subscribeToUserSubscriptions(
      user.uid,
      (nextSubs) => {
        setSubscriptions(nextSubs);
        setDataLoading(false);
        setSyncError(null);
      },
      (error) => {
        setSyncError(formatFirebaseError(error, 'Could not sync subscriptions from Firestore.'));
        setDataLoading(false);
      }
    );

    const unsubscribeSettings = subscribeToUserSettings(
      user.uid,
      (nextSettings) => {
        // Avoid overwriting local state while the user is actively typing a debounced setting update
        if (Date.now() - pendingSettingsWriteRef.current < 800) {
          return;
        }
        setSettings(nextSettings);
      },
      (error) => {
        setSyncError(formatFirebaseError(error, 'Could not sync settings from Firestore.'));
      }
    );

    return () => {
      unsubscribeSubs();
      unsubscribeSettings();
    };
  }, [user, retryKey]);

  function notify(text: string, tone: 'success' | 'info' | 'error' = 'success') {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }

  async function copyToClipboard(text: string, label = 'Copied to clipboard') {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${label} copied`, 'success');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
      notify(`${label} copied`, 'success');
    }
  }

  const appState: AppState = useMemo(
    () => ({ version: 1, settings, subscriptions }),
    [settings, subscriptions]
  );

  const stats = useMemo(
    () => calculateDashboardStats(subscriptions, settings.usdToBdtRate),
    [subscriptions, settings.usdToBdtRate]
  );

  const totalHistoryCount = useMemo(
    () => subscriptions.reduce((acc, s) => acc + s.history.length, 0),
    [subscriptions]
  );

  async function handleEmailAuth(mode: AuthMode, email: string, password: string) {
    if (!auth) {
      setAuthError('Firebase is not configured yet.');
      return;
    }
    setSigningIn(true);
    setAuthError('');
    try {
      if (mode === 'signup') {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      setAuthError(
        formatFirebaseError(
          err,
          mode === 'signup'
            ? 'Could not create account. Please try again.'
            : 'Could not sign in. Please check your email and password.'
        )
      );
    } finally {
      setSigningIn(false);
    }
  }

  async function handleResetPassword(email: string): Promise<boolean> {
    if (!auth) {
      setAuthError('Firebase is not configured yet.');
      return false;
    }
    setAuthError('');
    try {
      await sendPasswordResetEmail(auth, email);
      return true;
    } catch (err) {
      setAuthError(formatFirebaseError(err, 'Could not send password reset email.'));
      return false;
    }
  }

  async function handleSignOut() {
    if (!auth) return;
    setSigningOut(true);
    try {
      await signOut(auth);
    } catch (err) {
      notify(formatFirebaseError(err, 'Failed to sign out. Please try again.'), 'error');
    } finally {
      setSigningOut(false);
    }
  }

  function updateSettings(patch: Partial<AppSettings>) {
    const nextSettings: AppSettings = { ...settingsRef.current, ...patch };
    setSettings(nextSettings);

    if (!user) return;

    const uid = user.uid;
    const isTextEdit = 'defaultPaymentInfo' in patch || 'customTemplates' in patch;
    pendingSettingsWriteRef.current = Date.now();

    if (isTextEdit) {
      if (settingsDebounceRef.current) {
        window.clearTimeout(settingsDebounceRef.current);
      }
      settingsDebounceRef.current = window.setTimeout(() => {
        pendingSettingsWriteRef.current = Date.now();
        saveUserSettings(uid, settingsRef.current).catch((err) => {
          notify(formatFirebaseError(err, 'Failed to save settings to cloud.'), 'error');
        });
      }, 400);
    } else {
      saveUserSettings(uid, nextSettings).catch((err) => {
        notify(formatFirebaseError(err, 'Failed to save settings to cloud.'), 'error');
      });
    }
  }

  async function persistSubscription(sub: Subscription, fallbackMessage: string) {
    if (!user) return;
    try {
      await saveSubscriptionDoc(user.uid, sub);
    } catch (err) {
      const message = formatFirebaseError(err, fallbackMessage);
      notify(message, 'error');
      setSyncError(message);
    }
  }

  async function handleSaveSubscription(sub: Subscription) {
    if (!user) {
      throw new Error('You must be signed in to save subscriptions.');
    }
    try {
      await saveSubscriptionDoc(user.uid, sub);
      setSubModalOpen(false);
      setEditingSub(null);
      notify(editingSub ? `Updated ${sub.name}` : `Added ${sub.name}`, 'success');
    } catch (err) {
      const message = formatFirebaseError(
        err,
        'Could not save subscription. Your form input is safe—please retry.'
      );
      notify(message, 'error');
      throw new Error(message);
    }
  }

  function handleDeleteSubscription(sub: Subscription) {
    if (!user) return;
    const uid = user.uid;
    setConfirmState({
      title: `Delete "${sub.name}"?`,
      description:
        'This will permanently remove the subscription, its member list, and archived payment history from Cloud Firestore across all your devices.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await deleteSubscriptionDoc(uid, sub.id);
          notify(`Deleted ${sub.name}`, 'info');
        } catch (err) {
          notify(formatFirebaseError(err, 'Could not delete subscription.'), 'error');
        }
      },
    });
  }

  function handleTogglePaid(subId: string, memberId: string) {
    const sub = subscriptions.find((s) => s.id === subId);
    if (!sub) return;
    const today = getTodayIso();
    const updated: Subscription = {
      ...sub,
      members: sub.members.map((m) => {
        if (m.id !== memberId || m.isAdmin || m.isPaused) return m;
        const nextPaid = !m.paid;
        return {
          ...m,
          paid: nextPaid,
          paidAt: nextPaid ? today : undefined,
          paymentMethod: nextPaid ? (m.paymentMethod ?? 'bKash') : undefined,
        };
      }),
    };
    void persistSubscription(updated, 'Could not update payment status.');
  }

  function handleSetPaymentMethod(subId: string, memberId: string, method: PaymentMethodTag) {
    const sub = subscriptions.find((s) => s.id === subId);
    if (!sub) return;
    const updated: Subscription = {
      ...sub,
      members: sub.members.map((m) =>
        m.id === memberId ? { ...m, paymentMethod: method } : m
      ),
    };
    void persistSubscription(updated, 'Could not update payment method.');
  }

  function handleTogglePause(subId: string, memberId: string) {
    const sub = subscriptions.find((s) => s.id === subId);
    if (!sub) return;
    const updated: Subscription = {
      ...sub,
      members: sub.members.map((m) =>
        m.id === memberId && !m.isAdmin ? { ...m, isPaused: !m.isPaused } : m
      ),
    };
    void persistSubscription(updated, 'Could not update member pause status.');
  }

  async function executeRollover(sub: Subscription) {
    if (!user) return;
    const archive = archiveCurrentCycle(sub, settings.usdToBdtRate);
    const nextDate = advanceBillingDate(sub.nextBillingDate, sub.billingDay, sub.billingCycle);
    const updated: Subscription = {
      ...sub,
      nextBillingDate: nextDate,
      history: [archive, ...sub.history],
      members: sub.members.map((m) =>
        m.isAdmin
          ? { ...m, paid: true }
          : { ...m, paid: false, paidAt: undefined, paymentMethod: undefined }
      ),
    };

    try {
      await saveSubscriptionDoc(user.uid, updated);
      notify(`${sub.name} rolled over to next cycle & archived`, 'success');
    } catch (err) {
      notify(formatFirebaseError(err, 'Could not roll over subscription.'), 'error');
    }
  }

  function handleRollover(sub: Subscription, summary: SubscriptionSummary) {
    if (summary.pendingNonAdminCount > 0) {
      setConfirmState({
        title: `Roll over "${sub.name}" with unpaid members?`,
        description: `${summary.pendingNonAdminCount} ${
          summary.pendingNonAdminCount === 1 ? 'member is' : 'members are'
        } still marked unpaid. Archiving now will freeze their unpaid status in History and reset all toggles for the next cycle.`,
        confirmLabel: 'Archive & Advance',
        onConfirm: () => {
          setConfirmState(null);
          void executeRollover(sub);
        },
      });
      return;
    }
    void executeRollover(sub);
  }

  function handleDeleteArchive(subId: string, archiveId: string) {
    const sub = subscriptions.find((s) => s.id === subId);
    if (!sub || !user) return;
    const uid = user.uid;
    setConfirmState({
      title: 'Delete archived cycle?',
      description: 'This will remove this archived payment record permanently.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: async () => {
        setConfirmState(null);
        const updated: Subscription = {
          ...sub,
          history: sub.history.filter((h) => h.id !== archiveId),
        };
        try {
          await saveSubscriptionDoc(uid, updated);
          notify('Deleted archived cycle', 'info');
        } catch (err) {
          notify(formatFirebaseError(err, 'Could not delete archived cycle.'), 'error');
        }
      },
    });
  }

  function handleClearAllHistory() {
    if (!user) return;
    const uid = user.uid;
    setConfirmState({
      title: 'Clear all payment history?',
      description:
        'This removes all archived cycle records across every subscription while keeping your active subscriptions and members intact.',
      confirmLabel: 'Clear History',
      danger: true,
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await clearAllUserHistory(uid, subscriptions);
          notify('Cleared all archived history', 'info');
        } catch (err) {
          notify(formatFirebaseError(err, 'Could not clear history.'), 'error');
        }
      },
    });
  }

  async function handleImportState(next: AppState) {
    if (!user) {
      throw new Error('You must be signed in to import a backup.');
    }
    try {
      const existingIds = subscriptions.map((s) => s.id);
      await replaceAllUserData(user.uid, next, existingIds);
    } catch (err) {
      throw new Error(formatFirebaseError(err, 'Failed to import backup to Cloud Firestore.'));
    }
  }

  function handleResetSampleData() {
    if (!user) return;
    const uid = user.uid;
    setConfirmState({
      title: 'Reset to sample data?',
      description:
        'This replaces your current subscriptions and settings with the 3 default sample plans across all synced devices.',
      confirmLabel: 'Reset Data',
      danger: true,
      onConfirm: async () => {
        setConfirmState(null);
        setSettingsOpen(false);
        const seeded = createSeedState();
        seeded.settings.theme = settings.theme;
        try {
          await replaceAllUserData(
            uid,
            seeded,
            subscriptions.map((s) => s.id)
          );
          notify('Restored sample subscriptions', 'info');
        } catch (err) {
          notify(formatFirebaseError(err, 'Could not reset sample data.'), 'error');
        }
      },
    });
  }

  // Render read-only share view if #view=... is present (accessible without signing in)
  if (shareSnapshot) {
    return (
      <ReadOnlyShareView
        snapshot={shareSnapshot}
        onExit={() => {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
          setShareSnapshot(null);
        }}
      />
    );
  }

  // Auth initialization loading screen
  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 px-4">
        <img src="/icon.svg" alt="SubSplit" className="h-10 w-10 rounded-xl" />
        <div className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" />
          <span>Checking sign-in status…</span>
        </div>
      </div>
    );
  }

  // Auth gate when unauthenticated or missing Firebase config
  if (!user) {
    return (
      <AuthGate
        theme={settings.theme}
        onToggleTheme={() =>
          updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
        }
        isConfigured={isFirebaseConfigured}
        missingEnvVars={missingFirebaseEnvVars}
        submitting={signingIn}
        error={authError}
        onClearError={() => setAuthError('')}
        onSubmit={handleEmailAuth}
        onResetPassword={handleResetPassword}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <Header
        theme={settings.theme}
        user={{
          displayName: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
        }}
        signingOut={signingOut}
        onToggleTheme={() =>
          updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
        }
        onOpenSettings={() => setSettingsOpen(true)}
        onNewSubscription={() => {
          setEditingSub(null);
          setSubModalOpen(true);
        }}
        onSignOut={() => void handleSignOut()}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
        {syncError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span className="break-words">{syncError}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setRetryKey((k) => k + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-white/70 dark:bg-zinc-900/70 px-2.5 py-1 text-[11px] font-medium hover:bg-white dark:hover:bg-zinc-900 transition-colors"
              >
                <RefreshCw className="h-3 w-3" />
                Retry
              </button>
              <button
                type="button"
                onClick={() => setSyncError(null)}
                className="rounded-lg p-1 hover:bg-rose-500/10 transition-colors"
                aria-label="Dismiss error"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {dataLoading ? (
          <div className="space-y-4" aria-busy="true" aria-live="polite">
            <div className="inline-flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" />
              <span>Syncing your subscriptions…</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {Array.from({ length: 2 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-24 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse"
                />
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-64 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 animate-pulse"
                />
              ))}
            </div>
          </div>
        ) : (
          <>
            <DashboardKpis stats={stats} />

            {/* Tabs */}
            <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-1">
              <button
                type="button"
                onClick={() => setActiveTab('subscriptions')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === 'subscriptions'
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Subscriptions ({subscriptions.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  activeTab === 'history'
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <History className="h-3.5 w-3.5" />
                History ({totalHistoryCount})
              </button>
            </div>

            {/* Full-width 3-column grid */}
            {activeTab === 'subscriptions' ? (
              subscriptions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-12 text-center">
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    No subscriptions tracked yet
                  </h3>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Add your first shared plan (YouTube, ChatGPT, Spotify, domain, etc.) to start splitting costs cleanly across your devices.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSub(null);
                      setSubModalOpen(true);
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-semibold text-white transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Subscription
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
                  {stats.timeline.map(({ subscription, summary }) => (
                    <SubscriptionCard
                      key={subscription.id}
                      subscription={subscription}
                      summary={summary}
                      settings={settings}
                      onTogglePaid={handleTogglePaid}
                      onSetPaymentMethod={handleSetPaymentMethod}
                      onTogglePause={handleTogglePause}
                      onEdit={(sub) => {
                        setEditingSub(sub);
                        setSubModalOpen(true);
                      }}
                      onDelete={handleDeleteSubscription}
                      onRollover={handleRollover}
                      onCopyText={(text, label) => copyToClipboard(text, label)}
                    />
                  ))}
                </div>
              )
            ) : (
              <HistoryView
                subscriptions={subscriptions}
                onDeleteArchive={handleDeleteArchive}
                onClearAllHistory={handleClearAllHistory}
              />
            )}
          </>
        )}
      </main>

      <footer className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 py-5 text-center text-[11px] text-zinc-400 dark:text-zinc-500">
        SubSplit — Real-time sync powered by Firebase Cloud Firestore. Use Settings → Export JSON Backup anytime as a safety net.
      </footer>

      {/* Modals */}
      <SubscriptionModal
        open={subModalOpen}
        editing={editingSub}
        usdToBdtRate={settings.usdToBdtRate}
        onSave={handleSaveSubscription}
        onClose={() => {
          setSubModalOpen(false);
          setEditingSub(null);
        }}
      />

      <SettingsModal
        open={settingsOpen}
        state={appState}
        onUpdateSettings={updateSettings}
        onImportState={handleImportState}
        onResetSampleData={handleResetSampleData}
        onNotify={notify}
        onClose={() => setSettingsOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        confirmLabel={confirmState?.confirmLabel ?? 'Confirm'}
        danger={confirmState?.danger}
        onConfirm={() => {
          void confirmState?.onConfirm();
        }}
        onCancel={() => setConfirmState(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
