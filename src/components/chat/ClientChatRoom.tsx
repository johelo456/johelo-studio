"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Link2,
  Lock,
  MapPin,
  MessageCircle,
  Video,
} from "lucide-react";
import { JoheloLogo } from "@/components/ui/johelo-logo";
import { GradualBlur } from "@/components/ui/gradual-blur";
import { InlineLinkPreview } from "./InlineLinkPreview";
import type { ChatMessageItem, MeetingMode } from "@/lib/types";

interface ClientBookingView {
  id: string;
  client_name: string;
  service_interest: string;
  plan_name: string;
  meeting_mode: MeetingMode;
  requested_date: string;
  requested_slot: string;
  budget_range: string;
  status: string;
  payment_confirmed: number;
  lang: "es" | "en";
}

interface ClientChatRoomProps {
  booking: ClientBookingView;
  token: string;
  initialMessages: ChatMessageItem[];
  initialWhatsappUrl: string | null;
  calendarUrl?: string | null;
}

export function ClientChatRoom({
  booking: initialBooking,
  token,
  initialMessages,
  initialWhatsappUrl,
  calendarUrl = null,
}: ClientChatRoomProps) {
  const [booking, setBooking] = useState<ClientBookingView>(initialBooking);
  const [messages, setMessages] = useState<ChatMessageItem[]>(initialMessages);
  const [whatsappUrl, setWhatsappUrl] = useState<string | null>(initialWhatsappUrl);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const isEs = booking.lang !== "en";
  const threadScrollRef = useRef<HTMLDivElement>(null);

  const formatMsgTime = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString(isEs ? "es-CO" : "en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const formatMsgDivider = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    const time = formatMsgTime(iso);
    if (sameDay) return `${isEs ? "Hoy" : "Today"} · ${time}`;
    const dayStr = d.toLocaleDateString(isEs ? "es-CO" : "en-US", {
      month: "short",
      day: "numeric",
    });
    return `${dayStr} · ${time}`;
  };

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // Poll cleanly every 6 seconds while tab is visible so Joel's replies & deposit unlock appear live
  useEffect(() => {
    let alive = true;
    const poll = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(
          `/api/public/chat?bookingId=${encodeURIComponent(booking.id)}&k=${encodeURIComponent(token)}`
        );
        if (!res.ok || !alive) return;
        const json = (await res.json()) as {
          booking: ClientBookingView;
          messages: ChatMessageItem[];
          whatsappUrl: string | null;
        };
        setBooking(json.booking);
        setMessages(json.messages);
        setWhatsappUrl(json.whatsappUrl);
      } catch {
        // ignore transient errors
      }
    };
    const timer = window.setInterval(poll, 6000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [booking.id, token]);

  const handleSend = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/public/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: booking.id, token, text }),
      });
      const json = (await res.json()) as { ok?: boolean; message?: ChatMessageItem; error?: string };
      if (!res.ok || !json.message) {
        setError(json.error || "No se pudo enviar.");
        return;
      }
      setMessages((prev) => [...prev, json.message!]);
      setDraft("");
    } catch {
      setError("Error de conexión. Intenta de nuevo.");
    } finally {
      setSending(false);
    }
  };

  const copyRoomLink = () => {
    if (typeof window === "undefined") return;
    navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div className="flex min-h-svh flex-col bg-johelo-ink text-johelo-paper">
      {/* Frosted iOS 16–Inspired Sticky Navigation Header */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-johelo-ink/82 backdrop-blur-2xl backdrop-saturate-150">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href="/" className="inline-flex items-center gap-2.5 text-johelo-paper no-underline">
            <JoheloLogo className="h-7 w-auto text-johelo-orange" />
            <div>
              <p className="m-0 text-[14px] font-bold tracking-[-0.015em]">Johelo Studio</p>
              <p className="m-0 flex items-center gap-1.5 text-[11px] text-johelo-paper/58">
                <span className="h-1.5 w-1.5 rounded-full bg-johelo-green" aria-hidden="true" />
                {isEs ? "Sala privada de tu proyecto" : "Private project room"}
              </p>
            </div>
          </a>

          <button
            type="button"
            onClick={copyRoomLink}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-white/14 bg-white/[0.06] px-3.5 text-xs font-semibold text-johelo-paper transition-colors hover:bg-white/[0.11] active:scale-[0.98]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-johelo-green" /> : <Copy className="h-3.5 w-3.5" />}
            {copied
              ? isEs
                ? "Enlace copiado"
                : "Link copied"
              : isEs
              ? "Guardar enlace"
              : "Save room link"}
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3.5 px-3.5 py-4 sm:gap-4 sm:px-6 sm:py-5">
        {/* Appointment Summary + WhatsApp Deposit Gate Banner */}
        <section className="rounded-[22px] border border-white/10 bg-johelo-ink-soft/95 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="m-0 text-[17px] font-bold tracking-[-0.02em] text-johelo-paper sm:text-lg">
                {isEs ? `Hola, ${booking.client_name}` : `Hey, ${booking.client_name}`}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-xs text-johelo-paper/72">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-johelo-orange" />
                  {booking.requested_date} · {booking.requested_slot}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  {booking.meeting_mode === "in_person" ? (
                    <MapPin className="h-3.5 w-3.5 text-johelo-orange" />
                  ) : (
                    <Video className="h-3.5 w-3.5 text-johelo-gold" />
                  )}
                  {booking.meeting_mode === "in_person"
                    ? "Bucaramanga"
                    : isEs
                    ? "Videollamada"
                    : "Video call"}
                </span>
                <span className="font-semibold text-johelo-gold">
                  {booking.plan_name || booking.service_interest}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {calendarUrl && (
                <a
                  href={calendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/14 bg-white/[0.06] px-3.5 text-xs font-semibold text-johelo-paper no-underline transition-colors hover:border-johelo-orange hover:text-johelo-orange"
                >
                  <Calendar className="h-3.5 w-3.5 text-johelo-orange" />
                  {isEs ? "Agregar a Google Calendar" : "Add to Google Calendar"}
                </a>
              )}

              {booking.payment_confirmed && whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-johelo-green px-4 text-xs font-bold text-johelo-ink no-underline shadow-md"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isEs ? "Adelanto confirmado · Abrir WhatsApp" : "Deposit confirmed · Open WhatsApp"}
                </a>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-black/35 px-3.5 py-2 text-[11px] text-johelo-paper/68">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-johelo-gold" />
                  <span>
                    {isEs
                      ? "WhatsApp directo se habilita al confirmar tu adelanto."
                      : "Direct WhatsApp unlocks once your deposit is confirmed."}
                  </span>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Live Chat Thread — iOS 16 Messages Dark Craft adapted to Johelo Obsidian + Orange */}
        <section className="flex flex-1 flex-col overflow-hidden rounded-[26px] border border-white/10 bg-[#14110e] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.85)]">
          <div className="relative flex-1 overflow-hidden">
            <div
              ref={threadScrollRef}
              className="h-full max-h-[62svh] overflow-y-auto px-3.5 pt-4 pb-8 sm:max-h-none sm:px-5 sm:pt-5"
            >
              {messages.map((msg, idx) => {
                const isStudio = msg.sender === "studio";
                const prev = idx > 0 ? messages[idx - 1] : null;
                const next = idx < messages.length - 1 ? messages[idx + 1] : null;
                const prevMs = prev ? Date.parse(prev.created_at) : 0;
                const currMs = Date.parse(msg.created_at);
                const showTimeDivider =
                  idx === 0 ||
                  (!Number.isNaN(prevMs) && !Number.isNaN(currMs) && currMs - prevMs > 15 * 60 * 1000);
                const isFirstInGroup = showTimeDivider || !prev || prev.sender !== msg.sender;
                const isLastInGroup = !next || next.sender !== msg.sender;
                const isLastOverallClientMsg =
                  !isStudio &&
                  messages.slice(idx + 1).every((later) => later.sender === "studio");

                return (
                  <div key={msg.id}>
                    {showTimeDivider && (
                      <div className="my-3.5 flex justify-center">
                        <span className="font-mono-tech rounded-full bg-white/[0.05] px-2.5 py-0.5 text-[10px] font-medium text-johelo-paper/48">
                          {formatMsgDivider(msg.created_at)}
                        </span>
                      </div>
                    )}

                    <div
                      className={`flex items-end gap-2 ${isStudio ? "justify-start" : "justify-end"} ${
                        isFirstInGroup ? "mt-2.5" : "mt-1"
                      }`}
                    >
                      {/* Studio avatar aligned on bottom-left of last consecutive studio bubble */}
                      {isStudio && (
                        <div className="w-6 shrink-0">
                          {isLastInGroup && (
                            <span
                              aria-hidden="true"
                              className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-johelo-orange/35 bg-johelo-orange/15 text-[10px] font-black text-johelo-orange"
                            >
                              J
                            </span>
                          )}
                        </div>
                      )}

                      <div className={`max-w-[82%] sm:max-w-[72%] ${isStudio ? "" : "flex flex-col items-end"}`}>
                        {isStudio && isFirstInGroup && (
                          <span className="mb-1 ml-2.5 block text-[10.5px] font-semibold text-johelo-paper/48">
                            Joel · Johelo Studio
                          </span>
                        )}

                        <div
                          className={`relative px-3.5 py-2.5 text-[14.5px] leading-[1.45] sm:text-[14px] ${
                            isStudio
                              ? `bg-[#241f1b] text-johelo-paper border border-white/[0.08] ${
                                  isLastInGroup
                                    ? "rounded-[20px] rounded-bl-[6px]"
                                    : "rounded-[20px]"
                                }`
                              : `bg-johelo-orange text-johelo-ink font-medium shadow-[0_6px_18px_-8px_rgba(255,106,0,0.55)] ${
                                  isLastInGroup
                                    ? "rounded-[20px] rounded-br-[6px]"
                                    : "rounded-[20px]"
                                }`
                          }`}
                        >
                          <p className="m-0 whitespace-pre-wrap break-words">{msg.body}</p>
                          {msg.links.length > 0 && (
                            <div className="mt-1.5 space-y-2">
                              {msg.links.map((lk, lkIdx) => (
                                <InlineLinkPreview key={`${msg.id}-lk-${lkIdx}`} link={lk} />
                              ))}
                            </div>
                          )}
                        </div>

                        {isLastOverallClientMsg && (
                          <span className="mt-1 mr-1.5 block text-[10px] font-medium text-johelo-paper/45">
                            {msg.read_by_studio === 1
                              ? isEs
                                ? `Leído · ${formatMsgTime(msg.created_at)}`
                                : `Read · ${formatMsgTime(msg.created_at)}`
                              : isEs
                              ? `Entregado · ${formatMsgTime(msg.created_at)}`
                              : `Delivered · ${formatMsgTime(msg.created_at)}`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            {/* Subtle iOS GradualBlur above composer */}
            <GradualBlur
              position="bottom"
              target="parent"
              container={threadScrollRef}
              height="2.5rem"
              strength={1.3}
              layers={5}
              curve="bezier"
              exponential
              tint="rgba(20, 17, 14, 0.85)"
              autoHide
              zIndex={10}
            />
          </div>

          {/* iOS 16 Messages-sendField Frosted Pill Composer */}
          <form
            onSubmit={handleSend}
            className="border-t border-white/10 bg-[#100d0b]/92 px-3 pt-2.5 pb-3 backdrop-blur-xl sm:px-4 sm:py-3.5"
            style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
          >
            <p className="mb-2 flex items-center gap-1.5 px-1 text-[11px] text-johelo-paper/52">
              <Link2 className="h-3.5 w-3.5 shrink-0 text-johelo-orange" />
              <span>
                {isEs
                  ? "Pega enlaces de YouTube, imágenes o webs — cargan aquí mismo."
                  : "Paste YouTube, image, or website links — they load right inside."}
              </span>
            </p>
            <div className="flex items-end gap-1.5 rounded-[24px] border border-white/14 bg-white/[0.06] py-1.5 pr-1.5 pl-4 transition-colors focus-within:border-johelo-orange/75">
              <textarea
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder={
                  isEs
                    ? "Escribe tu mensaje o pega un enlace..."
                    : "Message Joel or paste a link..."
                }
                className="max-h-28 min-h-[34px] flex-1 resize-none border-0 bg-transparent py-1.5 text-[16px] leading-snug text-johelo-paper placeholder:text-johelo-paper/40 focus:outline-none sm:text-[14px]"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                aria-label={isEs ? "Enviar mensaje" : "Send message"}
                className="inline-flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-johelo-orange text-johelo-ink shadow-[0_4px_12px_rgba(255,106,0,0.4)] transition-all hover:brightness-110 active:scale-95 disabled:opacity-30 disabled:shadow-none"
              >
                <ArrowUp className="h-4 w-4 stroke-[2.6]" aria-hidden="true" />
              </button>
            </div>
            {error && <p className="mt-2 mb-0 px-1 text-xs text-johelo-orange">{error}</p>}
          </form>
        </section>

        {booking.payment_confirmed === 1 && whatsappUrl && (
          <div className="flex items-center justify-center pb-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-semibold text-johelo-green no-underline hover:underline"
            >
              <MessageCircle className="h-4 w-4" />
              {isEs ? "Abrir conversación directa en WhatsApp" : "Continue directly on WhatsApp"}
            </a>
          </div>
        )}
      </main>
    </div>
  );
}
