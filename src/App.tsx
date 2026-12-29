import { useEffect, useMemo, useRef, useState } from 'react';
import { History, LayoutGrid, Plus } from 'lucide-react';
import type { AppSettings, AppState, PaymentMethodTag, Subscription } from './types';
import { advanceBillingDate, getTodayIso } from './utils/dates';
import { calculateDashboardStats, type SubscriptionSummary } from './utils/math';
import { buildGroupBroadcast } from './utils/reminders';
import { downloadIcsFile } from './utils/ics';
import { createShareSnapshot, decodeShareHash, encodeShareLink } from './utils/shareLink';
import {
  THEME_KEY,
  archiveCurrentCycle,
  createSeedState,
  loadState,
  saveState,
} from './utils/storage';
import { BroadcastModal } from './components/BroadcastModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DashboardKpis, UpcomingRenewalsPanel } from './components/DashboardSummary';
import { Header } from './components/Header';
import { HistoryModal, HistoryView } from './components/HistoryView';
import { ReadOnlyShareView } from './components/ReadOnlyShareView';
import { SettingsModal } from './components/SettingsModal';
import { SubscriptionCard } from './components/SubscriptionCard';
import { SubscriptionModal } from './components/SubscriptionModal';
import { Toast, type ToastMessage } from './components/Toast';

type ViewTab = 'subscriptions' | 'history';
type StatusFilter = 'all' | 'pending' | 'due-soon' | 'paid';

export function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [shareSnapshot, setShareSnapshot] = useState(() =>
    typeof window !== 'undefined' ? decodeShareHash(window.location.hash) : null
  );
  const [activeTab, setActiveTab] = useState<ViewTab>('subscriptions');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const [subModalOpen, setSubModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [historySubId, setHistorySubId] = useState<string | null>(null);
  const [broadcastState, setBroadcastState] = useState<{
    subName: string;
    message: string;
  } | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Sync state to localStorage
  useEffect(() => {
    saveState(state);
  }, [state]);

  // Apply dark/light theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.theme === 'dark') {
      root.classList.add('dark');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#09090b');
    } else {
      root.classList.remove('dark');
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#f8fafc');
    }
    try {
      localStorage.setItem(THEME_KEY, state.settings.theme);
    } catch {
      // Ignore
    }
  }, [state.settings.theme]);

  // Listen to hash changes for #view=... read-only share links
  useEffect(() => {
    function onHashChange() {
      setShareSnapshot(decodeShareHash(window.location.hash));
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function notify(text: string, tone: 'success' | 'info' | 'error' = 'success') {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }

  async function copyToClipboard(text: string, label = 'Copied to clipboard') {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${label} copied`, 'success');
    } catch {
      // Fallback for older/non-HTTPS contexts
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

  const stats = useMemo(
    () => calculateDashboardStats(state.subscriptions, state.settings.usdToBdtRate),
    [state.subscriptions, state.settings.usdToBdtRate]
  );

  const filteredItems = useMemo(() => {
    if (statusFilter === 'all') return stats.timeline;
    if (statusFilter === 'pending') return stats.timeline.filter((i) => i.summary.pendingToCollectBdt > 0);
    if (statusFilter === 'due-soon')
      return stats.timeline.filter(
        (i) => i.summary.status === 'due-soon' || i.summary.status === 'overdue'
      );
    return stats.timeline.filter((i) => i.summary.status === 'paid');
  }, [stats.timeline, statusFilter]);

  const totalHistoryCount = useMemo(
    () => state.subscriptions.reduce((acc, s) => acc + s.history.length, 0),
    [state.subscriptions]
  );

  const historyModalSub = useMemo(
    () => state.subscriptions.find((s) => s.id === historySubId) ?? null,
    [state.subscriptions, historySubId]
  );

  function updateSettings(patch: Partial<AppSettings>) {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }

  function handleSaveSubscription(sub: Subscription) {
    setState((prev) => {
      const exists = prev.subscriptions.some((s) => s.id === sub.id);
      return {
        ...prev,
        subscriptions: exists
          ? prev.subscriptions.map((s) => (s.id === sub.id ? sub : s))
          : [sub, ...prev.subscriptions],
      };
    });
    setSubModalOpen(false);
    setEditingSub(null);
    notify(editingSub ? `Updated ${sub.name}` : `Added ${sub.name}`, 'success');
  }

  function handleDeleteSubscription(sub: Subscription) {
    setConfirmState({
      title: `Delete "${sub.name}"?`,
      description:
        'This will permanently remove the subscription, its member list, and archived payment history from local storage.',
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          subscriptions: prev.subscriptions.filter((s) => s.id !== sub.id),
        }));
        setConfirmState(null);
        notify(`Deleted ${sub.name}`, 'info');
      },
    });
  }

  function handleTogglePaid(subId: string, memberId: string) {
    const today = getTodayIso();
    setState((prev) => ({
      ...prev,
      subscriptions: prev.subscriptions.map((sub) => {
        if (sub.id !== subId) return sub;
        return {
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
      }),
    }));
  }

  function handleSetPaymentMethod(subId: string, memberId: string, method: PaymentMethodTag) {
    setState((prev) => ({
      ...prev,
      subscriptions: prev.subscriptions.map((sub) => {
        if (sub.id !== subId) return sub;
        return {
          ...sub,
          members: sub.members.map((m) =>
            m.id === memberId ? { ...m, paymentMethod: method } : m
          ),
        };
      }),
    }));
  }

  function handleTogglePause(subId: string, memberId: string) {
    setState((prev) => ({
      ...prev,
      subscriptions: prev.subscriptions.map((sub) => {
        if (sub.id !== subId) return sub;
        return {
          ...sub,
          members: sub.members.map((m) =>
            m.id === memberId && !m.isAdmin ? { ...m, isPaused: !m.isPaused } : m
          ),
        };
      }),
    }));
  }

  function executeRollover(sub: Subscription) {
    const archive = archiveCurrentCycle(sub, state.settings.usdToBdtRate);
    const nextDate = advanceBillingDate(sub.nextBillingDate, sub.billingDay, sub.billingCycle);

    setState((prev) => ({
      ...prev,
      subscriptions: prev.subscriptions.map((s) => {
        if (s.id !== sub.id) return s;
        return {
          ...s,
          nextBillingDate: nextDate,
          history: [archive, ...s.history],
          members: s.members.map((m) =>
            m.isAdmin
              ? { ...m, paid: true }
              : { ...m, paid: false, paidAt: undefined, paymentMethod: undefined }
          ),
        };
      }),
    }));
    notify(`${sub.name} rolled over to next cycle & archived`, 'success');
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
          executeRollover(sub);
          setConfirmState(null);
        },
      });
      return;
    }
    executeRollover(sub);
  }

  function handleScrollToSubscription(id: string) {
    setActiveTab('subscriptions');
    setStatusFilter('all');
    window.setTimeout(() => {
      const el = document.getElementById(`sub-card-${id}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedId(id);
        window.setTimeout(() => setHighlightedId(null), 2400);
      }
    }, 60);
  }

  function handleShareLink(sub: Subscription, summary: SubscriptionSummary) {
    const snapshot = createShareSnapshot(sub, summary, state.settings);
    const url = encodeShareLink(snapshot);
    copyToClipboard(url, 'Read-only share link');
  }

  function handleDownloadIcs(sub: Subscription, summary: SubscriptionSummary) {
    downloadIcsFile(sub, summary);
    notify(`Downloaded ${sub.name} calendar alert (.ics)`, 'success');
  }

  function handleOpenBroadcast(sub: Subscription, summary: SubscriptionSummary) {
    const message = buildGroupBroadcast(sub, summary, state.settings);
    setBroadcastState({ subName: sub.name, message });
  }

  function handleResetSampleData() {
    setConfirmState({
      title: 'Reset to sample data?',
      description:
        'This replaces your current subscriptions and settings with the 3 default sample plans.',
      confirmLabel: 'Reset Data',
      danger: true,
      onConfirm: () => {
        const theme = state.settings.theme;
        const seeded = createSeedState();
        seeded.settings.theme = theme;
        setState(seeded);
        setConfirmState(null);
        setSettingsOpen(false);
        notify('Restored sample subscriptions', 'info');
      },
    });
  }

  // Render read-only share view if #view=... is present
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

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <Header
        usdToBdtRate={state.settings.usdToBdtRate}
        theme={state.settings.theme}
        onUpdateUsdRate={(rate) => {
          updateSettings({ usdToBdtRate: rate });
          notify(`Exchange rate updated to $1 = ৳${rate}`, 'info');
        }}
        onToggleTheme={() =>
          updateSettings({ theme: state.settings.theme === 'dark' ? 'light' : 'dark' })
        }
        onOpenSettings={() => setSettingsOpen(true)}
        onNewSubscription={() => {
          setEditingSub(null);
          setSubModalOpen(true);
        }}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
        <DashboardKpis stats={stats} />

        {/* Side-by-side main workspace */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Primary area: Tabs, filters & subscription grid */}
          <div className="xl:col-span-9 space-y-3.5 order-2 xl:order-1 min-w-0">
            {/* Tabs + Status Filters */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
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
                  Subscriptions ({state.subscriptions.length})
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

              {activeTab === 'subscriptions' && state.subscriptions.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'pending', label: 'Pending' },
                      { id: 'due-soon', label: 'Due Soon' },
                      { id: 'paid', label: 'Settled' },
                    ] as { id: StatusFilter; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setStatusFilter(f.id)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        statusFilter === f.id
                          ? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                          : 'border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Main Content Area */}
            {activeTab === 'subscriptions' ? (
              state.subscriptions.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-12 text-center">
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    No subscriptions tracked yet
                  </h3>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Add your first shared plan (YouTube, ChatGPT, Spotify, domain, etc.) to start splitting costs cleanly.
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
              ) : filteredItems.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-800 p-10 text-center">
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    No subscriptions match the selected filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => setStatusFilter('all')}
                    className="mt-2 text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                  >
                    Show all subscriptions
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                  {filteredItems.map(({ subscription, summary }) => (
                    <SubscriptionCard
                      key={subscription.id}
                      subscription={subscription}
                      summary={summary}
                      settings={state.settings}
                      highlighted={highlightedId === subscription.id}
                      onTogglePaid={handleTogglePaid}
                      onSetPaymentMethod={handleSetPaymentMethod}
                      onTogglePause={handleTogglePause}
                      onEdit={(sub) => {
                        setEditingSub(sub);
                        setSubModalOpen(true);
                      }}
                      onDelete={handleDeleteSubscription}
                      onRollover={handleRollover}
                      onOpenBroadcast={handleOpenBroadcast}
                      onDownloadIcs={handleDownloadIcs}
                      onOpenHistory={(sub) => setHistorySubId(sub.id)}
                      onShareLink={handleShareLink}
                      onCopyText={(text, label) => copyToClipboard(text, label)}
                    />
                  ))}
                </div>
              )
            ) : (
              <HistoryView subscriptions={state.subscriptions} />
            )}
          </div>

          {/* Right sticky sidebar: Upcoming Renewals */}
          <div className="xl:col-span-3 xl:sticky xl:top-[72px] order-1 xl:order-2 min-w-0">
            <UpcomingRenewalsPanel
              stats={stats}
              onSelectSubscription={handleScrollToSubscription}
            />
          </div>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 py-5 text-center text-[11px] text-zinc-400 dark:text-zinc-500">
        SubSplit — 100% client-side, stored locally in your browser. Use Settings → Export JSON Backup anytime.
      </footer>

      {/* Modals */}
      <SubscriptionModal
        open={subModalOpen}
        editing={editingSub}
        usdToBdtRate={state.settings.usdToBdtRate}
        onSave={handleSaveSubscription}
        onClose={() => {
          setSubModalOpen(false);
          setEditingSub(null);
        }}
      />

      <SettingsModal
        open={settingsOpen}
        state={state}
        onUpdateSettings={updateSettings}
        onImportState={(next) => setState(next)}
        onResetSampleData={handleResetSampleData}
        onNotify={notify}
        onClose={() => setSettingsOpen(false)}
      />

      <BroadcastModal
        open={Boolean(broadcastState)}
        subName={broadcastState?.subName ?? ''}
        initialMessage={broadcastState?.message ?? ''}
        onCopy={(text) => {
          copyToClipboard(text, 'Group summary');
          setBroadcastState(null);
        }}
        onClose={() => setBroadcastState(null)}
      />

      <HistoryModal
        subscription={historyModalSub}
        onClose={() => setHistorySubId(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        confirmLabel={confirmState?.confirmLabel ?? 'Confirm'}
        danger={confirmState?.danger}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;
