import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { EmailLog } from '../../types';
import { api } from '../../lib/api';
import { Mail, RefreshCw, CheckCircle2, Clock, X, ShieldCheck, Send, Zap, AlertTriangle, AlertCircle, ExternalLink } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  currentUserEmail?: string;
}

export const EmailOutboxModal: React.FC<Props> = ({ isOpen, onClose, currentUserEmail }) => {
  const [emails, setEmails] = useState<EmailLog[]>([]);
  const [retrying, setRetrying] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<EmailLog | null>(null);
  const [filter, setFilter] = useState<'all' | 'mine' | 'failed'>('all');
  const [engineStatus, setEngineStatus] = useState<{
    engine: string;
    configured: boolean;
    apiKeyStatus: string;
    senderIdentity: string;
    engineState: string;
  } | null>(null);
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testSuccessNotice, setTestSuccessNotice] = useState<string | null>(null);

  const fetchEmails = async () => {
    try {
      const [emailData, statusData] = await Promise.all([
        api.getEmails(),
        api.getEmailEngineStatus().catch(() => null)
      ]);
      setEmails(emailData);
      if (statusData) {
        setEngineStatus(statusData);
      }
      if (!selectedEmail && emailData.length > 0) {
        setSelectedEmail(emailData[0]);
      }
    } catch (err) {
      console.error('Failed to load emails:', err);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchEmails();
    }
  }, [isOpen]);

  const handleRetry = async () => {
    try {
      setRetrying(true);
      await api.retryEmails();
      await fetchEmails();
    } catch (err) {
      console.error('Retry failed:', err);
    } finally {
      setRetrying(false);
    }
  };

  const handleSendTestDispatch = async () => {
    try {
      setIsSendingTest(true);
      setTestSuccessNotice(null);
      const recipient = currentUserEmail || 'demo.patient@nishcare.health';
      await api.sendTestEmail({
        recipientEmail: recipient,
        recipientName: 'Verified User',
        subject: 'NishCare SendGrid Dispatch Test',
        message: 'SendGrid by Twilio delivery verification from NishCare Health Platform.'
      });
      setTestSuccessNotice(`Test email dispatched via SendGrid to ${recipient}`);
      await fetchEmails();
      setTimeout(() => setTestSuccessNotice(null), 4000);
    } catch (err: any) {
      console.error('Test email failed:', err);
    } finally {
      setIsSendingTest(false);
    }
  };

  if (!isOpen) return null;

  const filteredEmails = emails.filter(e => {
    if (filter === 'mine' && currentUserEmail) {
      return e.recipientEmail.toLowerCase() === currentUserEmail.toLowerCase();
    }
    if (filter === 'failed') {
      return e.status === 'failed' || e.status === 'retrying';
    }
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden transition-colors"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-850">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900 flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">SendGrid (Twilio) Email Outbox & Logs</h2>
                <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> SendGrid by Twilio
                </span>
                {engineStatus?.configured ? (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    Live API Active
                  </span>
                ) : (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                    Sandbox Mode
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Transactional patient booking confirmations, doctor reminders, .ics calendar invites & background retry queue
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSendTestDispatch}
              disabled={isSendingTest}
              className="px-3 py-1.5 text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-200 dark:border-blue-800 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
            >
              <Send className={`w-3.5 h-3.5 ${isSendingTest ? 'animate-pulse' : ''}`} />
              {isSendingTest ? 'Sending...' : 'Send Test via SendGrid'}
            </button>
            <button
              onClick={handleRetry}
              disabled={retrying}
              className="px-3.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 border border-slate-300 dark:border-slate-700 rounded-xl flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${retrying ? 'animate-spin text-blue-600 dark:text-blue-400' : ''}`} />
              {retrying ? 'Retrying Failed...' : 'Retry Worker'}
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {testSuccessNotice && (
          <div className="px-6 py-2 bg-emerald-50 dark:bg-emerald-950/80 border-b border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {testSuccessNotice}
            </span>
            <button onClick={() => setTestSuccessNotice(null)} className="text-emerald-600 hover:underline cursor-pointer">Dismiss</button>
          </div>
        )}

        {/* Sender Identity Warning Alert if any email failed due to unverified sender */}
        {emails.some(e => e.lastError && (e.lastError.includes('verified Sender Identity') || e.lastError.includes('Sender Identity Error') || e.lastError.includes('from address does not match'))) && (
          <div className="px-6 py-3 bg-amber-50 dark:bg-amber-950/80 border-b border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1">
              <p className="font-bold">SendGrid Sender Authentication Required</p>
              <p className="text-amber-800 dark:text-amber-300">
                SendGrid requires outgoing emails to be sent from an authorized Single Sender or authenticated domain. In your SendGrid Dashboard, verify a Single Sender (e.g. your email) and set <code className="px-1.5 py-0.5 bg-amber-100 dark:bg-amber-900/60 font-mono rounded text-[11px]">SENDGRID_FROM_EMAIL</code> in Settings to that verified address.
              </p>
            </div>
            <a
              href="https://app.sendgrid.com/settings/sender_auth/senders/new"
              target="_blank"
              rel="noreferrer"
              className="shrink-0 px-2.5 py-1 text-[11px] font-bold text-amber-900 dark:text-amber-100 bg-amber-200/80 dark:bg-amber-800/80 hover:bg-amber-300 rounded-lg flex items-center gap-1 transition"
            >
              Verify Sender <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}

        {/* Filter Bar */}
        <div className="px-6 py-2.5 bg-slate-50 dark:bg-slate-850/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-full text-xs font-medium border border-slate-200/70 dark:border-slate-700">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 text-xs font-bold rounded-full transition cursor-pointer ${
                filter === 'all' ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              All Dispatched ({emails.length})
            </button>
            {currentUserEmail && (
              <button
                onClick={() => setFilter('mine')}
                className={`px-3 py-1 text-xs font-bold rounded-full transition cursor-pointer ${
                  filter === 'mine' ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                My Account ({emails.filter(e => e.recipientEmail.toLowerCase() === currentUserEmail.toLowerCase()).length})
              </button>
            )}
            <button
              onClick={() => setFilter('failed')}
              className={`px-3 py-1 text-xs font-bold rounded-full transition cursor-pointer ${
                filter === 'failed' ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Failed / Retrying ({emails.filter(e => e.status === 'failed' || e.status === 'retrying').length})
            </button>
          </div>

          <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
            SendGrid Queue: Running (Background Check 20s)
          </span>
        </div>

        {/* Content Body: Left List, Right Preview */}
        <div className="flex-1 flex overflow-hidden">
          {/* Email List */}
          <div className="w-2/5 border-r border-slate-200 dark:border-slate-800 overflow-y-auto bg-slate-50/50 dark:bg-slate-900/50 p-2 space-y-1.5">
            {filteredEmails.length === 0 ? (
              <div className="p-8 text-center text-slate-400 dark:text-slate-500">
                <Mail className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No emails found in this view</p>
              </div>
            ) : (
              filteredEmails.map(email => {
                const isSelected = selectedEmail?.id === email.id;
                return (
                  <button
                    key={email.id}
                    onClick={() => setSelectedEmail(email)}
                    className={`w-full text-left p-3 rounded-2xl border transition flex flex-col gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/80 dark:bg-blue-950/60 border-blue-300 dark:border-blue-700 shadow-xs'
                        : 'bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[170px]">
                        {email.recipientName} ({email.recipientRole})
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500">
                        {new Date(email.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate line-clamp-1">
                      {email.subject}
                    </p>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                        {email.recipientEmail}
                      </span>
                      {email.status === 'delivered' ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded">
                          <CheckCircle2 className="w-3 h-3" /> SendGrid Delivered
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.5 rounded">
                          <Clock className="w-3 h-3" /> Retry #{email.retryCount}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Email Preview */}
          <div className="w-3/5 flex flex-col bg-white dark:bg-slate-900 overflow-hidden">
            {selectedEmail ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Email Meta */}
                <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850 space-y-2">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {selectedEmail.subject}
                    </h3>
                    <div className="flex items-center gap-1.5">
                      <span className="shrink-0 px-2 py-0.5 text-xs font-medium rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        SendGrid
                      </span>
                      <span className="shrink-0 px-2 py-0.5 text-xs font-medium rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        {selectedEmail.templateType}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <div>
                      <span className="text-slate-400 dark:text-slate-500">To: </span>
                      <strong className="text-slate-800 dark:text-slate-200">{selectedEmail.recipientName}</strong> &lt;{selectedEmail.recipientEmail}&gt;
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400 dark:text-slate-500">Timestamp: </span>
                      {new Date(selectedEmail.createdAt).toLocaleString()}
                    </div>
                  </div>

                  {selectedEmail.lastError && (
                    <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800/80 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="font-semibold text-rose-900 dark:text-rose-100">Dispatch Diagnostic Note:</p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-rose-700 dark:text-rose-300 font-mono">{selectedEmail.lastError}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Rendered HTML Sandbox Preview */}
                <div className="flex-1 p-4 overflow-y-auto bg-slate-100 dark:bg-slate-950">
                  <div className="bg-white rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 overflow-hidden max-w-xl mx-auto p-4">
                    <div
                      dangerouslySetInnerHTML={{ __html: selectedEmail.bodyHtml }}
                      className="text-slate-800"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-slate-400 dark:text-slate-500">
                <p className="text-sm">Select an email to view full message content</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
