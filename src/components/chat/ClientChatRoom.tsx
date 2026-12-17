"use client";

import { useEffect, useRef, useState } from "react";
import {
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Link2,
  Lock,
  MapPin,
  MessageCircle,
  Send,
  Video,
} from "lucide-react";
import { JoheloLogo } from "@/components/ui/johelo-logo";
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
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-johelo-paper/10 bg-johelo-ink/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <a href="/" className="inline-flex items-center gap-2.5 text-johelo-paper no-underline">
            <JoheloLogo className="h-7 w-auto text-johelo-orange" />
            <div>
              <p className="m-0 text-sm font-bold">Johelo Studio</p>
              <p className="m-0 text-[11px] text-johelo-paper/55">
                {isEs ? "Sala privada de tu proyecto" : "Private project room"}
              </p>
            </div>
          </a>

          <button
            type="button"
            onClick={copyRoomLink}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-johelo-paper/15 bg-johelo-paper/5 px-3.5 text-xs font-semibold text-johelo-paper hover:bg-johelo-paper/10"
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

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 px-4 py-5 sm:px-6">
        {/* Appointment Summary + WhatsApp Deposit Gate Banner */}
        <section className="rounded-2xl border border-johelo-paper/10 bg-johelo-ink-soft p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="m-0 text-lg font-bold text-johelo-paper">
                {isEs ? `Hola, ${booking.client_name}` : `Hey, ${booking.client_name}`}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-johelo-paper/72">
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
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-johelo-paper/16 bg-johelo-paper/6 px-3.5 text-xs font-semibold text-johelo-paper no-underline transition-colors hover:border-johelo-orange hover:text-johelo-orange"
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
                <div className="inline-flex items-center gap-2 rounded-2xl border border-johelo-paper/10 bg-black/35 px-3.5 py-2 text-[11px] text-johelo-paper/68">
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

        {/* Live Chat Thread */}
        <section className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-johelo-paper/10 bg-[#15120f]">
          <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
            {messages.map((msg) => {
              const isStudio = msg.sender === "studio";
              return (
                <div
                  key={msg.id}
                  className={`flex ${isStudio ? "justify-start" : "justify-end"}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm sm:max-w-[75%] ${
                      isStudio
                        ? "rounded-tl-sm border border-johelo-paper/10 bg-[#201b17] text-johelo-paper"
                        : "rounded-tr-sm bg-johelo-orange text-johelo-ink font-medium"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-3 text-[10px] font-bold opacity-75">
                      <span>{isStudio ? "Joel · Johelo Studio" : booking.client_name}</span>
                    </div>
                    <p className="m-0 leading-relaxed whitespace-pre-wrap break-words">
                      {msg.body}
                    </p>
                    {msg.links.length > 0 && (
                      <div className="mt-1 space-y-2">
                        {msg.links.map((lk, idx) => (
                          <InlineLinkPreview key={`${msg.id}-lk-${idx}`} link={lk} />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSend}
            className="border-t border-johelo-paper/10 bg-johelo-footer p-3 sm:p-4"
          >
            <p className="mb-2 flex items-center gap-1.5 text-[11px] text-johelo-paper/55">
              <Link2 className="h-3.5 w-3.5 text-johelo-orange" />
              {isEs
                ? "Puedes pegar enlaces de YouTube, imágenes o webs de referencia y cargarán aquí mismo."
                : "Paste YouTube, image, or website links — they load inline right inside this chat."}
            </p>
            <div className="flex items-end gap-2">
              <textarea
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={
                  isEs
                    ? "Cuéntame más detalles o pega un enlace de referencia..."
                    : "Share more details or paste a reference link..."
                }
                className="flex-1 resize-none rounded-2xl border border-johelo-paper/14 bg-johelo-ink-soft px-3.5 py-2.5 text-[16px] text-johelo-paper placeholder:text-johelo-paper/40 focus:border-johelo-orange focus:outline-none sm:text-sm"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                aria-label={isEs ? "Enviar mensaje" : "Send message"}
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl bg-johelo-orange text-johelo-ink transition-opacity hover:opacity-95 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            {error && <p className="mt-2 mb-0 text-xs text-johelo-orange">{error}</p>}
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
