import React, { useState, useEffect, useCallback, useRef } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useStore } from '../../context/StoreContext';
import { InboxThread, InboxChannel, InboxChannelsConfig } from '../../types';
import { formatBDT } from '../../utils/formatters';
import {
  MessageSquare,
  Send,
  Sparkles,
  Search,
  RefreshCw,
  CheckCircle2,
  Copy,
  Check,
  Link2,
  Save,
  ExternalLink,
  AlertCircle,
  Bot,
  Inbox,
  SendHorizontal,
} from 'lucide-react';

interface WebhookInfo {
  whatsappCallbackUrl: string;
  whatsappVerifyToken: string;
  messengerCallbackUrl: string;
  messengerVerifyToken: string;
}

interface PublicLinksInfo {
  appInboxUrl: string;
  whatsappUrl: string;
  messengerUrl: string;
}

const CHANNEL_LABELS: Record<InboxChannel, string> = {
  app: 'App Inbox',
  whatsapp: 'WhatsApp',
  messenger: 'Facebook Messenger',
};

export const AdminInbox: React.FC = () => {
  const { showToast, updateSettings } = useStore();

  const [subTab, setSubTab] = useState<'messages' | 'channels'>('messages');
  const [threads, setThreads] = useState<InboxThread[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [channelFilter, setChannelFilter] = useState<'all' | InboxChannel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingThreads, setLoadingThreads] = useState(true);

  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);
  const [triggeringAi, setTriggeringAi] = useState(false);

  // Channel linking config state
  const [channelsConfig, setChannelsConfig] = useState<InboxChannelsConfig | null>(null);
  const [webhooks, setWebhooks] = useState<WebhookInfo | null>(null);
  const [publicLinks, setPublicLinks] = useState<PublicLinksInfo | null>(null);
  const [savingChannels, setSavingChannels] = useState(false);
  const [testingChannel, setTestingChannel] = useState<'whatsapp' | 'messenger' | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Form inputs for WhatsApp & Messenger linking
  const [waEnabled, setWaEnabled] = useState(true);
  const [waAutoAi, setWaAutoAi] = useState(true);
  const [waPhoneDisplay, setWaPhoneDisplay] = useState('8801639201444');
  const [waPhoneNumberId, setWaPhoneNumberId] = useState('');
  const [waAccessToken, setWaAccessToken] = useState('');

  const [fbEnabled, setFbEnabled] = useState(true);
  const [fbAutoAi, setFbAutoAi] = useState(true);
  const [fbPageName, setFbPageName] = useState("Ibraat's Collection");
  const [fbPageUsername, setFbPageUsername] = useState('ibraatscollection');
  const [fbPageId, setFbPageId] = useState('');
  const [fbAccessToken, setFbAccessToken] = useState('');

  const [appAutoAi, setAppAutoAi] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const fetchThreads = useCallback(async () => {
    setLoadingThreads(true);
    try {
      const res = await fetch('/api/inbox/threads');
      const data = await res.json();
      if (data.success && Array.isArray(data.threads)) {
        setThreads(data.threads);
        setSelectedThreadId((prev) => prev || data.threads[0]?.id || null);
      }
    } catch (e) {
      console.warn('Admin inbox fetch warning:', e);
    } finally {
      setLoadingThreads(false);
    }
  }, []);

  const fetchChannels = useCallback(async () => {
    try {
      const res = await fetch('/api/inbox/channels');
      const data = await res.json();
      if (data.success) {
        setChannelsConfig(data.config);
        setWebhooks(data.webhooks);
        setPublicLinks(data.publicLinks);

        if (data.config) {
          setAppAutoAi(data.config.appInbox?.autoReplyWithAi !== false);
          setWaEnabled(data.config.whatsapp?.enabled !== false);
          setWaAutoAi(data.config.whatsapp?.autoReplyWithAi !== false);
          setWaPhoneDisplay(data.config.whatsapp?.businessPhoneDisplay || '8801639201444');
          setWaPhoneNumberId(data.config.whatsapp?.phoneNumberId || '');

          setFbEnabled(data.config.messenger?.enabled !== false);
          setFbAutoAi(data.config.messenger?.autoReplyWithAi !== false);
          setFbPageName(data.config.messenger?.pageName || "Ibraat's Collection");
          setFbPageUsername(data.config.messenger?.pageUsername || 'ibraatscollection');
          setFbPageId(data.config.messenger?.pageId || '');
        }
      }
    } catch (e) {
      console.warn('Admin inbox channels fetch warning:', e);
    }
  }, []);

  useEffect(() => {
    fetchThreads();
    fetchChannels();
  }, [fetchThreads, fetchChannels]);

  // Real-time Firestore listener on inbox_threads
  useEffect(() => {
    const colRef = collection(db, 'inbox_threads');
    const unsub = onSnapshot(
      colRef,
      (snap) => {
        const list: InboxThread[] = [];
        snap.forEach((docSnap) => {
          const data = docSnap.data() as InboxThread;
          if (data && data.id) list.push(data);
        });
        if (list.length > 0) {
          list.sort((a, b) => (b.lastMessageMs || 0) - (a.lastMessageMs || 0));
          setThreads(list);
          setSelectedThreadId((prev) => prev || list[0]?.id || null);
        }
      },
      (err) => {
        console.warn('Firestore inbox_threads listener note:', err);
      }
    );
    return () => unsub();
  }, []);

  // Real-time WebSocket push (/ws/inbox)
  useEffect(() => {
    let ws: WebSocket | null = null;
    try {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      ws = new WebSocket(`${proto}//${window.location.host}/ws/inbox`);
      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === 'inbox:thread_updated' && payload.thread?.id) {
            const incoming: InboxThread = payload.thread;
            setThreads((prev) => {
              const next = [incoming, ...prev.filter((t) => t.id !== incoming.id)];
              next.sort((a, b) => (b.lastMessageMs || 0) - (a.lastMessageMs || 0));
              return next;
            });
          }
        } catch {}
      };
    } catch {}
    return () => {
      try {
        ws?.close();
      } catch {}
    };
  }, []);

  const selectedThread = threads.find((t) => t.id === selectedThreadId) || null;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedThread?.messages?.length, selectedThreadId]);

  const handleSelectThread = async (thread: InboxThread) => {
    setSelectedThreadId(thread.id);
    if (thread.unreadCount > 0) {
      try {
        await fetch(`/api/inbox/threads/${encodeURIComponent(thread.id)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ unreadCount: 0 }),
        });
        setThreads((prev) =>
          prev.map((t) => (t.id === thread.id ? { ...t, unreadCount: 0 } : t))
        );
      } catch {}
    }
  };

  const handleToggleThreadAi = async (thread: InboxThread) => {
    const nextVal = !thread.aiAutoReply;
    try {
      const res = await fetch(`/api/inbox/threads/${encodeURIComponent(thread.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aiAutoReply: nextVal }),
      });
      const data = await res.json();
      if (data.success && data.thread) {
        setThreads((prev) => prev.map((t) => (t.id === thread.id ? data.thread : t)));
        showToast(
          nextVal
            ? 'এই চ্যাটের জন্য AI অটো-রিপ্লে চালু করা হয়েছে'
            : 'এই চ্যাটের জন্য AI অটো-রিপ্লে বিরতিতে রাখা হয়েছে',
          'info'
        );
      }
    } catch {}
  };

  const handleToggleThreadStatus = async (thread: InboxThread) => {
    const nextStatus = thread.status === 'resolved' ? 'open' : 'resolved';
    try {
      const res = await fetch(`/api/inbox/threads/${encodeURIComponent(thread.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, unreadCount: 0 }),
      });
      const data = await res.json();
      if (data.success && data.thread) {
        setThreads((prev) => prev.map((t) => (t.id === thread.id ? data.thread : t)));
      }
    } catch {}
  };

  const handleSendAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThread || !replyText.trim() || sendingReply) return;

    setSendingReply(true);
    try {
      const res = await fetch('/api/inbox/admin/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          threadId: selectedThread.id,
          text: replyText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'রিপ্লে পাঠাতে ব্যর্থ হয়েছে');
      }
      setReplyText('');
      if (data.thread) {
        setThreads((prev) => prev.map((t) => (t.id === data.thread.id ? data.thread : t)));
      }
      if (data.message?.deliveryError) {
        showToast(`ইনবক্সে সেভ হয়েছে (${data.message.deliveryError})`, 'warning');
      } else {
        showToast('রিপ্লে পাঠানো হয়েছে!', 'success');
      }
    } catch (err: any) {
      showToast(err?.message || 'রিপ্লে পাঠাতে সমস্যা হয়েছে', 'error');
    } finally {
      setSendingReply(false);
    }
  };

  const handleTriggerAiReply = async () => {
    if (!selectedThread || triggeringAi) return;
    setTriggeringAi(true);
    try {
      const res = await fetch('/api/inbox/admin/ai-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ threadId: selectedThread.id }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'AI রিপ্লে তৈরি করতে ব্যর্থ হয়েছে');
      }
      if (data.thread) {
        setThreads((prev) => prev.map((t) => (t.id === data.thread.id ? data.thread : t)));
      }
      showToast('AI উত্তর পাঠিয়েছে!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'AI রিপ্লে দিতে সমস্যা হয়েছে', 'error');
    } finally {
      setTriggeringAi(false);
    }
  };

  const handleSaveChannels = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingChannels(true);
    try {
      const res = await fetch('/api/inbox/channels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appInbox: {
            enabled: true,
            autoReplyWithAi: appAutoAi,
          },
          whatsapp: {
            enabled: waEnabled,
            businessPhoneDisplay: waPhoneDisplay,
            phoneNumberId: waPhoneNumberId,
            ...(waAccessToken.trim() ? { accessToken: waAccessToken.trim() } : {}),
            autoReplyWithAi: waAutoAi,
          },
          messenger: {
            enabled: fbEnabled,
            pageName: fbPageName,
            pageUsername: fbPageUsername,
            pageId: fbPageId,
            ...(fbAccessToken.trim() ? { pageAccessToken: fbAccessToken.trim() } : {}),
            autoReplyWithAi: fbAutoAi,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'চ্যানেল সেটিংস সেভ করতে ব্যর্থ হয়েছে');
      }
      setWaAccessToken('');
      setFbAccessToken('');
      if (data.config) {
        await updateSettings({ inboxChannels: data.config }).catch(() => {});
      }
      await fetchChannels();
      showToast('WhatsApp ও Facebook Messenger ইনবক্স লিংক সেটিংস সেভ হয়েছে!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'সেটিংস সেভ করতে সমস্যা হয়েছে', 'error');
    } finally {
      setSavingChannels(false);
    }
  };

  const handleTestWebhook = async (channel: 'whatsapp' | 'messenger') => {
    setTestingChannel(channel);
    try {
      const res = await fetch('/api/inbox/webhook-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel,
          text:
            channel === 'whatsapp'
              ? 'আসসালামু আলাইকুম, WhatsApp থেকে মেসেজ দিচ্ছি। ঢাকার ভেতরে ও বাইরে ডেলিভারি চার্জ কত এবং কী কী প্রোডাক্ট আছে?'
              : 'হ্যালো, Facebook Messenger থেকে লিখছি। আপনাদের বেস্ট কালেকশন আর ডেলিভারি চার্জ সম্পর্কে জানতে চাই।',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'টেস্ট মেসেজ পাঠাতে ব্যর্থ হয়েছে');
      }
      if (data.thread) {
        setThreads((prev) => [data.thread, ...prev.filter((t) => t.id !== data.thread.id)]);
        setSelectedThreadId(data.thread.id);
        setSubTab('messages');
      }
      showToast(
        `${channel === 'whatsapp' ? 'WhatsApp' : 'Facebook Messenger'} থেকে মেসেজ ইনবক্সে এসেছে এবং AI রিপ্লাই দিয়েছে!`,
        'success'
      );
    } catch (err: any) {
      showToast(err?.message || 'টেস্ট করতে সমস্যা হয়েছে', 'error');
    } finally {
      setTestingChannel(null);
    }
  };

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    showToast('কপি করা হয়েছে!', 'info');
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const filteredThreads = threads.filter((t) => {
    if (channelFilter !== 'all' && t.channel !== channelFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        t.customerName.toLowerCase().includes(q) ||
        (t.customerPhone || '').toLowerCase().includes(q) ||
        t.lastMessageText.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalUnread = threads.reduce((sum, t) => sum + (t.unreadCount || 0), 0);
  const waCount = threads.filter((t) => t.channel === 'whatsapp').length;
  const fbCount = threads.filter((t) => t.channel === 'messenger').length;
  const aiActiveThreads = threads.filter((t) => t.aiAutoReply).length;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="bg-gray-950 rounded-2xl p-6 text-white border border-gray-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-[11px] text-gray-300 font-medium">
            <Inbox className="w-4 h-4 text-pink-400" />
            <span className="text-pink-300 font-bold uppercase tracking-wider">
              Unified Omnichannel Inbox
            </span>
            <span className="text-gray-500">·</span>
            <span>App + WhatsApp + Facebook Messenger</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
            ইউনিফাইড ইনবক্স ও AI অটো-রিপ্লে হাব
          </h1>
          <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
            অ্যাপ ইনবক্স, WhatsApp অথবা Facebook Messenger—যেকোনো জায়গায় কাস্টমার মেসেজ দিলে সরাসরি এখানে শো করবে এবং আপনার অ্যাপের AI সাথে সাথে উত্তর দেবে।
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSubTab(subTab === 'messages' ? 'channels' : 'messages')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Link2 className="w-4 h-4" />
            <span>
              {subTab === 'messages' ? 'WhatsApp ও Messenger লিংক করুন' : 'ইনবক্স মেসেজে ফিরুন'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              fetchThreads();
              fetchChannels();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingThreads ? 'animate-spin' : ''}`} />
            <span>রিফ্রেশ</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-1">
          <p className="text-[11px] font-semibold text-gray-500">মোট কনভার্সেশন</p>
          <p className="text-2xl font-extrabold text-gray-950 tabular-nums">{threads.length}</p>
          <p className="text-[11px] text-gray-500">সব চ্যানেল একসাথে</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-1">
          <p className="text-[11px] font-semibold text-gray-500">অপঠিত মেসেজ</p>
          <p className="text-2xl font-extrabold text-gray-950 tabular-nums">{totalUnread}</p>
          <p className="text-[11px] text-gray-500">তাৎক্ষণিক সিঙ্ক</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-1">
          <p className="text-[11px] font-semibold text-gray-500">WhatsApp ও Messenger</p>
          <p className="text-2xl font-extrabold text-gray-950 tabular-nums">
            {waCount} <span className="text-sm text-gray-400">/</span> {fbCount}
          </p>
          <p className="text-[11px] text-gray-500">
            WA {channelsConfig?.whatsapp?.connected ? 'যুক্ত' : 'লিংক রেডি'} · FB{' '}
            {channelsConfig?.messenger?.connected ? 'যুক্ত' : 'লিংক রেডি'}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-1">
          <p className="text-[11px] font-semibold text-gray-500">AI অটো-রিপ্লে সক্রিয়</p>
          <p className="text-2xl font-extrabold text-emerald-700 tabular-nums">
            {aiActiveThreads}
          </p>
          <p className="text-[11px] text-gray-500">২৪/৭ স্বয়ংক্রিয় উত্তর</p>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 pb-2.5">
        <button
          type="button"
          onClick={() => setSubTab('messages')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            subTab === 'messages'
              ? 'bg-gray-950 text-white'
              : 'text-gray-600 hover:text-gray-950 hover:bg-gray-100'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>ইউনিফাইড ইনবক্স ({threads.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('channels')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
            subTab === 'channels'
              ? 'bg-gray-950 text-white'
              : 'text-gray-600 hover:text-gray-950 hover:bg-gray-100'
          }`}
        >
          <Link2 className="w-4 h-4" />
          <span>WhatsApp ও Facebook Messenger লিংক সেটিংস</span>
        </button>
      </div>

      {/* SUB-TAB 1: UNIFIED INBOX MESSAGES */}
      {subTab === 'messages' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left: Thread List */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-gray-200 flex flex-col h-[640px] overflow-hidden">
            <div className="p-3.5 border-b border-gray-100 space-y-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="নাম, ফোন বা মেসেজ খুঁজুন..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-xs rounded-xl bg-gray-50 border border-gray-200 focus:bg-white focus:border-gray-950 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-4 gap-1 p-1 bg-gray-100 rounded-xl">
                {(['all', 'app', 'whatsapp', 'messenger'] as const).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setChannelFilter(ch)}
                    className={`py-1.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                      channelFilter === ch
                        ? 'bg-white text-gray-950 shadow-2xs'
                        : 'text-gray-600 hover:text-gray-950'
                    }`}
                  >
                    {ch === 'all'
                      ? 'সব'
                      : ch === 'app'
                      ? 'App'
                      : ch === 'whatsapp'
                      ? 'WhatsApp'
                      : 'Messenger'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
              {filteredThreads.length === 0 ? (
                <div className="p-6 text-center space-y-3">
                  <MessageSquare className="w-7 h-7 text-gray-300 mx-auto" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-gray-800">কোনো মেসেজ নেই</p>
                    <p className="text-[11px] text-gray-500">
                      অ্যাপ, WhatsApp বা Facebook Messenger থেকে কাস্টমার মেসেজ দিলেই এখানে দেখা যাবে।
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5 pt-2">
                    <button
                      type="button"
                      onClick={() => handleTestWebhook('whatsapp')}
                      disabled={testingChannel !== null}
                      className="px-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold cursor-pointer"
                    >
                      {testingChannel === 'whatsapp'
                        ? 'টেস্ট হচ্ছে...'
                        : 'WhatsApp টেস্ট মেসেজ দেখুন'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTestWebhook('messenger')}
                      disabled={testingChannel !== null}
                      className="px-3 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-800 text-[11px] font-bold cursor-pointer"
                    >
                      {testingChannel === 'messenger'
                        ? 'টেস্ট হচ্ছে...'
                        : 'Messenger টেস্ট মেসেজ দেখুন'}
                    </button>
                  </div>
                </div>
              ) : (
                filteredThreads.map((t) => {
                  const isSelected = t.id === selectedThreadId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleSelectThread(t)}
                      className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                        isSelected ? 'bg-gray-100' : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-gray-950 truncate">
                            {t.customerName}
                          </p>
                          <p className="text-[10px] text-gray-500 mt-0.5">
                            <span
                              className={
                                t.channel === 'whatsapp'
                                  ? 'text-emerald-700 font-semibold'
                                  : t.channel === 'messenger'
                                  ? 'text-blue-700 font-semibold'
                                  : 'text-gray-700 font-semibold'
                              }
                            >
                              {CHANNEL_LABELS[t.channel]}
                            </span>
                            {t.aiAutoReply ? ' · AI চালু' : ' · ম্যানুয়াল'}
                          </p>
                        </div>

                        <div className="text-right shrink-0 space-y-1">
                          <p className="text-[10px] text-gray-400 tabular-nums">
                            {new Date(t.lastMessageAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                          {t.unreadCount > 0 && (
                            <span className="inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-md bg-pink-600 text-white text-[10px] font-bold tabular-nums">
                              {t.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-gray-600 line-clamp-1 mt-1.5">
                        {t.lastSender === 'ai' ? 'AI: ' : t.lastSender === 'admin' ? 'আপনি: ' : ''}
                        {t.lastMessageText}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Active Conversation Panel */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-200 flex flex-col h-[640px] overflow-hidden">
            {!selectedThread ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2 text-gray-500">
                <MessageSquare className="w-8 h-8 text-gray-300" />
                <p className="text-sm font-bold text-gray-700">কোনো কনভার্সেশন সিলেক্ট করুন</p>
                <p className="text-xs max-w-sm">
                  বাম পাশ থেকে যেকোনো কাস্টমার চ্যাট সিলেক্ট করে AI উত্তর দেখুন অথবা সরাসরি রিপ্লাই দিন।
                </p>
              </div>
            ) : (
              <>
                {/* Thread Header */}
                <div className="px-5 py-3.5 border-b border-gray-200 flex flex-wrap items-center justify-between gap-3 bg-gray-50/70">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-gray-950 truncate">
                      {selectedThread.customerName}
                    </h3>
                    <p className="text-[11px] text-gray-500 tabular-nums">
                      {CHANNEL_LABELS[selectedThread.channel]}
                      {selectedThread.customerPhone ? ` · ${selectedThread.customerPhone}` : ''}
                      {selectedThread.externalUserId && !selectedThread.customerPhone
                        ? ` · ID: ${selectedThread.externalUserId}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleThreadAi(selectedThread)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                        selectedThread.aiAutoReply
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-white text-gray-600 border-gray-200'
                      }`}
                    >
                      <Bot className="w-3.5 h-3.5" />
                      <span>
                        {selectedThread.aiAutoReply ? 'AI অটো-রিপ্লে চালু' : 'AI বিরতিতে'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleThreadStatus(selectedThread)}
                      className="px-3 py-1.5 rounded-xl text-[11px] font-bold border border-gray-200 bg-white hover:bg-gray-100 text-gray-700 cursor-pointer"
                    >
                      {selectedThread.status === 'resolved' ? 'পুনরায় খুলুন' : 'সমাধান হয়েছে'}
                    </button>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-[#FAFAFA]">
                  {selectedThread.messages.map((m) => {
                    const isCustomer = m.sender === 'customer';
                    const isAi = m.sender === 'ai';
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isCustomer ? 'items-start' : 'items-end'}`}
                      >
                        <div
                          className={`p-3.5 rounded-2xl text-xs sm:text-sm max-w-[85%] leading-relaxed ${
                            isCustomer
                              ? 'bg-white border border-gray-200 text-gray-900 rounded-tl-sm'
                              : isAi
                              ? 'bg-gray-950 text-white rounded-tr-sm'
                              : 'bg-pink-700 text-white rounded-tr-sm'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 mb-1 text-[10px] font-semibold opacity-80">
                            <span>
                              {isCustomer
                                ? selectedThread.customerName
                                : isAi
                                ? 'AI অটো-রিপ্লে'
                                : 'অ্যাডমিন রিপ্লাই'}
                            </span>
                            <span>·</span>
                            <span className="tabular-nums">
                              {new Date(m.timestamp).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="whitespace-pre-line">{m.text}</p>

                          {m.createdOrder && (
                            <div className="mt-2.5 pt-2 border-t border-white/15 text-[11px] text-emerald-300 font-semibold tabular-nums">
                              অর্ডার কনফার্ম হয়েছে: #{m.createdOrder.orderNumber} ·{' '}
                              {formatBDT(m.createdOrder.totalAmount)} ({m.createdOrder.orderStatus})
                            </div>
                          )}

                          {!isCustomer && selectedThread.channel !== 'app' && m.deliveryStatus && (
                            <div className="mt-1.5 text-[10px] opacity-75">
                              {m.deliveryStatus === 'sent_to_channel'
                                ? `${CHANNEL_LABELS[selectedThread.channel]}-এ সরাসরি ডেলিভারড`
                                : m.deliveryError || 'অ্যাপ ইনবক্সে সেভ হয়েছে'}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Admin Reply Composer */}
                <form
                  onSubmit={handleSendAdminReply}
                  className="p-3.5 bg-white border-t border-gray-200 flex items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={handleTriggerAiReply}
                    disabled={triggeringAi}
                    title="সর্বশেষ মেসেজে AI দিয়ে উত্তর পাঠান"
                    className="px-3 py-2.5 rounded-xl border border-gray-200 hover:border-gray-950 bg-gray-50 hover:bg-gray-100 text-gray-900 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className={`w-3.5 h-3.5 text-pink-600 ${triggeringAi ? 'animate-spin' : ''}`} />
                    <span className="hidden sm:inline">AI রিপ্লাই</span>
                  </button>

                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    disabled={sendingReply}
                    placeholder={`${CHANNEL_LABELS[selectedThread.channel]}-এ সরাসরি উত্তর লিখুন...`}
                    className="flex-1 bg-gray-50 focus:bg-white text-xs sm:text-sm px-4 py-2.5 rounded-xl border border-gray-200 focus:border-gray-950 focus:outline-none"
                  />

                  <button
                    type="submit"
                    disabled={!replyText.trim() || sendingReply}
                    className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 ${
                      replyText.trim() && !sendingReply
                        ? 'bg-gray-950 hover:bg-gray-800 text-white cursor-pointer'
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>পাঠান</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: WHATSAPP & FACEBOOK MESSENGER LINKING & WEBHOOKS */}
      {subTab === 'channels' && (
        <form onSubmit={handleSaveChannels} className="space-y-6">
          {/* Unified Shareable Customer Inbox Link */}
          {publicLinks?.appInboxUrl && (
            <div className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <h2 className="text-sm font-bold text-gray-950">
                  কাস্টমার ইউনিফাইড ইনবক্স লিংক (App + WhatsApp + Messenger একসাথে)
                </h2>
                <p className="text-xs text-gray-500">
                  এই লিংকটি আপনার ফেসবুক পেজ বা বায়োতে শেয়ার করলে কাস্টমার এক জায়গা থেকেই অ্যাপ ইনবক্স, WhatsApp ও Messenger-এ মেসেজ দিতে পারবে।
                </p>
                <p className="text-xs font-mono text-gray-800 truncate pt-1">
                  {publicLinks.appInboxUrl}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy('inbox_url', publicLinks.appInboxUrl)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-950 hover:bg-gray-800 text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                {copiedKey === 'inbox_url' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === 'inbox_url' ? 'কপি হয়েছে' : 'লিংক কপি করুন'}</span>
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* WhatsApp Business Cloud API Card */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-gray-100">
                  <div>
                    <h3 className="text-base font-bold text-gray-950">
                      WhatsApp Business লিংক
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Meta WhatsApp Cloud API ওয়েবহুক যুক্ত করলে সব WhatsApp মেসেজ অ্যাপ ইনবক্সে আসবে এবং AI উত্তর দেবে
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-bold shrink-0 ${
                      channelsConfig?.whatsapp?.connected ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {channelsConfig?.whatsapp?.connected ? 'API সংযুক্ত' : 'লিংক রেডি'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 py-1">
                  <label className="text-xs font-semibold text-gray-900">
                    WhatsApp-এ AI অটো-রিপ্লে চালু
                  </label>
                  <input
                    type="checkbox"
                    checked={waAutoAi}
                    onChange={(e) => setWaAutoAi(e.target.checked)}
                    className="w-4 h-4 accent-gray-950 cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-800 block">
                    WhatsApp বিজনেস নাম্বার (কাস্টমার লিংকের জন্য)
                  </label>
                  <input
                    type="text"
                    value={waPhoneDisplay}
                    onChange={(e) => setWaPhoneDisplay(e.target.value)}
                    placeholder="8801639201444"
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:border-gray-950 focus:outline-none tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-800 block">
                    Meta WhatsApp Phone Number ID
                  </label>
                  <input
                    type="text"
                    value={waPhoneNumberId}
                    onChange={(e) => setWaPhoneNumberId(e.target.value)}
                    placeholder="Meta Developers → WhatsApp → API Setup থেকে Phone Number ID"
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:border-gray-950 focus:outline-none font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-800 block">
                    WhatsApp Permanent Access Token{' '}
                    {channelsConfig?.whatsapp?.hasAccessToken && (
                      <span className="text-emerald-700 font-normal">(সার্ভারে সেভ আছে)</span>
                    )}
                  </label>
                  <input
                    type="password"
                    value={waAccessToken}
                    onChange={(e) => setWaAccessToken(e.target.value)}
                    placeholder={
                      channelsConfig?.whatsapp?.hasAccessToken
                        ? 'নতুন টোকেন দিতে চাইলে এখানে লিখুন...'
                        : 'EAAG... (WhatsApp Cloud API Token)'
                    }
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:border-gray-950 focus:outline-none font-mono"
                  />
                </div>

                {/* Live Webhook Details */}
                {webhooks && (
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5 text-xs">
                    <p className="font-bold text-gray-900">
                      Meta Webhook কনফিগারেশন (কপি করে Meta-তে বসান):
                    </p>
                    <div className="space-y-1">
                      <span className="text-[10px] text-gray-500 block">Callback URL</span>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-gray-200 truncate">
                          {webhooks.whatsappCallbackUrl}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopy('wa_cb', webhooks.whatsappCallbackUrl)}
                          className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 cursor-pointer"
                        >
                          {copiedKey === 'wa_cb' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-gray-600" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] text-gray-500 block">Verify Token</span>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-gray-200 truncate">
                          {webhooks.whatsappVerifyToken}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopy('wa_vt', webhooks.whatsappVerifyToken)}
                          className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 cursor-pointer"
                        >
                          {copiedKey === 'wa_vt' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-gray-600" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleTestWebhook('whatsapp')}
                  disabled={testingChannel !== null}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold cursor-pointer"
                >
                  <SendHorizontal className="w-3.5 h-3.5" />
                  <span>
                    {testingChannel === 'whatsapp'
                      ? 'টেস্ট হচ্ছে...'
                      : 'WhatsApp → AI টেস্ট করুন'}
                  </span>
                </button>
                {publicLinks?.whatsappUrl && (
                  <a
                    href={publicLinks.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600 hover:text-gray-950"
                  >
                    <span>wa.me দেখুন</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            {/* Facebook Messenger Platform Card */}
            <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-gray-100">
                  <div>
                    <h3 className="text-base font-bold text-gray-950">
                      Facebook Messenger লিংক
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Facebook Page Messenger ওয়েবহুক যুক্ত করলে পেজের সব মেসেজ ইনবক্সে আসবে এবং AI রিপ্লাই দেবে
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-bold shrink-0 ${
                      channelsConfig?.messenger?.connected ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {channelsConfig?.messenger?.connected ? 'API সংযুক্ত' : 'লিংক রেডি'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 py-1">
                  <label className="text-xs font-semibold text-gray-900">
                    Facebook Messenger-এ AI অটো-রিপ্লে চালু
                  </label>
                  <input
                    type="checkbox"
                    checked={fbAutoAi}
                    onChange={(e) => setFbAutoAi(e.target.checked)}
                    className="w-4 h-4 accent-gray-950 cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-800 block">
                      Facebook পেজের নাম
                    </label>
                    <input
                      type="text"
                      value={fbPageName}
                      onChange={(e) => setFbPageName(e.target.value)}
                      placeholder="Ibraat's Collection"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:border-gray-950 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-800 block">
                      Page Username (m.me লিংক)
                    </label>
                    <input
                      type="text"
                      value={fbPageUsername}
                      onChange={(e) => setFbPageUsername(e.target.value)}
                      placeholder="ibraatscollection"
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:border-gray-950 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-800 block">
                    Facebook Page ID
                  </label>
                  <input
                    type="text"
                    value={fbPageId}
                    onChange={(e) => setFbPageId(e.target.value)}
                    placeholder="আপনার Facebook Page ID"
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:border-gray-950 focus:outline-none font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-800 block">
                    Facebook Page Access Token{' '}
                    {channelsConfig?.messenger?.hasAccessToken && (
                      <span className="text-emerald-700 font-normal">(সার্ভারে সেভ আছে)</span>
                    )}
                  </label>
                  <input
                    type="password"
                    value={fbAccessToken}
                    onChange={(e) => setFbAccessToken(e.target.value)}
                    placeholder={
                      channelsConfig?.messenger?.hasAccessToken
                        ? 'নতুন টোকেন দিতে চাইলে এখানে লিখুন...'
                        : 'EAAG... (pages_messaging permission)'
                    }
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:border-gray-950 focus:outline-none font-mono"
                  />
                </div>

                {/* Live Webhook Details */}
                {webhooks && (
                  <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5 text-xs">
                    <p className="font-bold text-gray-900">
                      Messenger Webhook কনফিগারেশন (Meta App → Messenger):
                    </p>
                    <div className="space-y-1">
                      <span className="text-[10px] text-gray-500 block">Callback URL</span>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-gray-200 truncate">
                          {webhooks.messengerCallbackUrl}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopy('fb_cb', webhooks.messengerCallbackUrl)}
                          className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 cursor-pointer"
                        >
                          {copiedKey === 'fb_cb' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-gray-600" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <span className="text-[10px] text-gray-500 block">Verify Token</span>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 text-[11px] bg-white px-2.5 py-1.5 rounded-lg border border-gray-200 truncate">
                          {webhooks.messengerVerifyToken}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopy('fb_vt', webhooks.messengerVerifyToken)}
                          className="p-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-100 cursor-pointer"
                        >
                          {copiedKey === 'fb_vt' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-gray-600" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleTestWebhook('messenger')}
                  disabled={testingChannel !== null}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-300 bg-blue-50 hover:bg-blue-100 text-blue-900 text-xs font-bold cursor-pointer"
                >
                  <SendHorizontal className="w-3.5 h-3.5" />
                  <span>
                    {testingChannel === 'messenger'
                      ? 'টেস্ট হচ্ছে...'
                      : 'Messenger → AI টেস্ট করুন'}
                  </span>
                </button>
                {publicLinks?.messengerUrl && (
                  <a
                    href={publicLinks.messengerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-gray-600 hover:text-gray-950"
                  >
                    <span>m.me দেখুন</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Save All Channels Bar */}
          <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-gray-600">
              <AlertCircle className="w-4 h-4 text-gray-500 shrink-0" />
              <span>
                সব Access Token নিরাপদে সার্ভারে সংরক্ষিত থাকে। সেভ করার সাথে সাথেই Webhook ও AI অটো-রিপ্লে সক্রিয় হবে।
              </span>
            </div>
            <button
              type="submit"
              disabled={savingChannels}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gray-950 hover:bg-gray-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {savingChannels ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>সেভ হচ্ছে...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>লিংক ও চ্যানেল সেটিংস সেভ করুন</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
