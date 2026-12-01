import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle, Mail, MapPin, MessageCircle, Phone, X } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { BSCLogoMark } from "../../components/BSCLogo";
import { CONTACTS, SERVICES, whatsappLink, type Service } from "./data";
import { scrollToId } from "./hooks";

/* =========================================================
   CONTACTO + FORMULÁRIO (grava em leads no Supabase)
========================================================= */

type Form = { name: string; email: string; phone: string; service: string; message: string };
const EMPTY: Form = { name: "", email: "", phone: "", service: SERVICES[0].title, message: "" };

export function Contact({
  request,
  onServiceUsed,
}: {
  request: { service: string; message?: string; bank?: string; simulation?: Record<string, unknown> } | null;
  onServiceUsed: () => void;
}) {
  const [form, setForm] = useState<Form>(EMPTY);
  const [sim, setSim] = useState<{ bank?: string; simulation?: Record<string, unknown> } | null>(null);
  const [status, setStatus] = useState<{ loading: boolean; ok: string | null; err: string | null }>({
    loading: false,
    ok: null,
    err: null,
  });

  /* Serviço escolhido noutra parte da página (hero, lista, modal) ou via ?servico= */
  useEffect(() => {
    if (request) {
      setForm((f) => ({ ...f, service: request.service, message: request.message ?? f.message }));
      setSim(request.simulation ? { bank: request.bank, simulation: request.simulation } : null);
      onServiceUsed();
    }
  }, [request, onServiceUsed]);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("servico");
    if (!q) return;
    const m = SERVICES.find((s) => s.title.toLowerCase().includes(q.toLowerCase()));
    if (m) setForm((f) => ({ ...f, service: m.title }));
  }, []);

  const change = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      setStatus({ loading: false, ok: null, err: "Por favor, indique o nome e o contacto WhatsApp." });
      return;
    }
    if (form.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) {
      setStatus({ loading: false, ok: null, err: "O email indicado não parece válido." });
      return;
    }
    setStatus({ loading: true, ok: null, err: null });
    try {
      // Só as colunas que o público pode preencher (ver migração v2).
      const { error } = await supabase.from("leads").insert({
        full_name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || null,
        need: form.service,
        message: form.message.trim() || null,
        source: sim ? "simulador" : "landing_bsc",
        ...(sim ? { bank: sim.bank ?? null, simulation: sim.simulation ?? null } : {}),
      });
      if (error) throw error;
      setSim(null);
      setStatus({ loading: false, ok: "Recebemos o seu pedido. Entraremos em contacto brevemente.", err: null });
      setForm(EMPTY);
    } catch (error) {
      console.error("Erro ao enviar pedido:", error);
      setStatus({
        loading: false,
        ok: null,
        err: "Não foi possível enviar o pedido. Tente novamente ou contacte-nos via WhatsApp.",
      });
    }
  }

  return (
    <section id="contact" className="bsc-section">
      <div className="bsc-container">
        <div className="bsc-panel bsc-fire bsc-noise bsc-contact" data-reveal>
          <div className="bsc-contact-copy">
            <p className="t-eyebrow is-accent">Próximo passo</p>
            <h2 className="t-heading bsc-contact-title">
              Vamos estruturar o próximo passo do seu <span className="t-orange">negócio.</span>
            </h2>
            <p className="t-lead">
              Conte-nos brevemente o que precisa. Analisamos o contexto e indicamos o caminho mais adequado.
            </p>

            <ul className="bsc-contact-list">
              <li>
                <MapPin size={16} />
                <div>
                  <span className="t-eyebrow">Localização</span>
                  <p>{CONTACTS.address}</p>
                </div>
              </li>
              <li>
                <Phone size={16} />
                <div>
                  <span className="t-eyebrow">Telefone</span>
                  <p>
                    {CONTACTS.phones.map((p, i) => (
                      <a key={p} href={`tel:${p.replace(/\s/g, "")}`}>
                        {p}
                        {i < CONTACTS.phones.length - 1 ? " · " : ""}
                      </a>
                    ))}
                  </p>
                </div>
              </li>
              <li>
                <Mail size={16} />
                <div>
                  <span className="t-eyebrow">Email</span>
                  <p>
                    <a href={`mailto:${CONTACTS.email}`}>{CONTACTS.email}</a>
                  </p>
                </div>
              </li>
            </ul>
          </div>

          <form className="bsc-form" onSubmit={submit} noValidate>
            <div className="bsc-form-head">
              <p className="bsc-form-title">Fale com a BSC</p>
              <a href={whatsappLink(form.service)} target="_blank" rel="noreferrer" className="bsc-link">
                <MessageCircle size={14} /> WhatsApp
              </a>
            </div>

            <div className="bsc-form-row">
              <label className="bsc-field">
                <span>Nome</span>
                <input name="name" value={form.name} onChange={change} placeholder="O seu nome" autoComplete="name" required />
              </label>
              <label className="bsc-field">
                <span>WhatsApp</span>
                <input name="phone" value={form.phone} onChange={change} placeholder="+258 …" autoComplete="tel" inputMode="tel" required />
              </label>
            </div>

            <label className="bsc-field">
              <span>
                Email <em>opcional</em>
              </span>
              <input name="email" type="email" value={form.email} onChange={change} placeholder="email@exemplo.com" autoComplete="email" />
            </label>

            <label className="bsc-field">
              <span>Interesse</span>
              <select name="service" value={form.service} onChange={change}>
                {SERVICES.map((s) => (
                  <option key={s.title}>{s.title}</option>
                ))}
              </select>
            </label>

            <label className="bsc-field">
              <span>
                Mensagem <em>opcional</em>
              </span>
              <textarea name="message" rows={form.message.includes("\n") ? 5 : 3} value={form.message} onChange={change} placeholder="Conte-nos brevemente o que precisa…" />
            </label>

            <button type="submit" className="bsc-btn bsc-btn--solid bsc-form-submit" disabled={status.loading}>
              {status.loading ? "A enviar…" : "Enviar solicitação"}
              {!status.loading && <ArrowRight size={16} />}
            </button>

            {status.ok && (
              <p className="bsc-form-msg is-ok" role="status">
                <CheckCircle size={16} /> {status.ok}
              </p>
            )}
            {status.err && (
              <p className="bsc-form-msg is-err" role="alert">
                {status.err}
              </p>
            )}
          </form>
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   RODAPÉ
========================================================= */

export function Footer() {
  const cols = [
    {
      title: "Serviços",
      items: SERVICES.slice(0, 4).map((s) => ({ label: s.title, id: "services" })),
    },
    {
      title: "Empresa",
      items: [
        { label: "Sobre nós", id: "about" },
        { label: "Comité executivo", id: "team" },
        { label: "Casos de intervenção", id: "cases" },
      ],
    },
  ];
  return (
    <footer className="bsc-footer">
      <div className="bsc-container">
        <div className="bsc-footer-top">
          <div className="bsc-footer-brand">
            <button className="group bsc-footer-logo" onClick={() => scrollToId("top")} aria-label="Voltar ao topo">
              <span className="bsc-footer-mark">
                <BSCLogoMark className="w-full h-full" />
              </span>
              <span className="t-display">BSC</span>
            </button>
            <p className="t-small">
              Business Services &amp; Consulting.
              <br />
              Consultoria e estruturação empresarial em Moçambique.
            </p>
          </div>

          {cols.map((c) => (
            <div key={c.title}>
              <p className="t-eyebrow is-accent">{c.title}</p>
              <ul>
                {c.items.map((it) => (
                  <li key={it.label}>
                    <button onClick={() => scrollToId(it.id)}>{it.label}</button>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <p className="t-eyebrow is-accent">Contacto</p>
            <ul>
              {CONTACTS.phones.map((p) => (
                <li key={p}>
                  <a href={`tel:${p.replace(/\s/g, "")}`}>{p}</a>
                </li>
              ))}
              <li>
                <a href={`mailto:${CONTACTS.email}`}>{CONTACTS.email}</a>
              </li>
            </ul>
          </div>
        </div>

        <svg className="bsc-footer-word" viewBox="0 0 1000 118" preserveAspectRatio="none" aria-hidden="true">
          <text x="0" y="104" textLength="1000" lengthAdjust="spacingAndGlyphs">
            BUSINESS SERVICES
          </text>
        </svg>

        <div className="bsc-footer-bottom">
          <span>
            © {new Date().getFullYear()} BSC — Business Services &amp; Consulting
          </span>
          <span>
            {CONTACTS.city} · <a href="/admin/login" className="bsc-footer-staff">Área da equipa</a>
          </span>
        </div>
      </div>
    </footer>
  );
}

/* =========================================================
   MODAL DE SERVIÇO
========================================================= */

export function ServiceModal({
  service,
  onClose,
  onRequest,
}: {
  service: Service | null;
  onClose: () => void;
  onRequest: (s: Service) => void;
}) {
  useEffect(() => {
    if (!service) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [service, onClose]);

  if (!service) return null;
  const i = SERVICES.indexOf(service);

  return (
    <div className="bsc-modal" onClick={onClose} role="dialog" aria-modal="true" aria-label={service.title}>
      <div className="bsc-modal-card bsc-panel" onClick={(e) => e.stopPropagation()}>
        <div className="bsc-modal-media">
          <img src={service.image} alt="" />
          <span className="t-display bsc-modal-n">{String(i + 1).padStart(2, "0")}</span>
          <button className="bsc-icon-btn bsc-modal-close" onClick={onClose} aria-label="Fechar">
            <X size={20} />
          </button>
        </div>
        <div className="bsc-modal-body">
          <p className="t-eyebrow is-accent">Linha de serviço</p>
          <h3 className="t-display">{service.title}</h3>
          <p className="t-lead">{service.desc}</p>
          <div className="bsc-hero-meta" style={{ opacity: 1 }}>
            <span className="t-eyebrow">{service.includesLabel}</span>
            <strong>{service.includes}</strong>
          </div>
          <div className="bsc-modal-actions">
            <button className="bsc-btn bsc-btn--solid" onClick={() => onRequest(service)}>
              Solicitar este serviço <ArrowRight size={16} />
            </button>
            <a className="bsc-link" href={whatsappLink(service.title)} target="_blank" rel="noreferrer">
              <MessageCircle size={14} /> Falar no WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

/* WhatsApp flutuante */
export function WhatsAppFab({ visible }: { visible: boolean }) {
  return (
    <a href={whatsappLink()} target="_blank" rel="noreferrer" className={`bsc-fab ${visible ? "is-in" : ""}`} aria-label="Falar no WhatsApp">
      <MessageCircle size={22} />
    </a>
  );
}

export const CONTACT_CSS = `
  /* Contacto */
  .bsc-contact {
    display: grid;
    gap: clamp(36px, 5vw, 64px);
    padding: clamp(28px, 5vw, 72px);
  }
  @media (min-width: 1000px) { .bsc-contact { grid-template-columns: 1fr 1fr; } }
  .bsc-contact-copy { position: relative; z-index: 2; }
  .bsc-fire .bsc-contact-list svg { color: #ffc4ad; }
  .bsc-fire .bsc-contact-list a:hover { color: #ffc4ad; }
  .bsc-fire .bsc-form { background: rgba(20, 0, 0, 0.32); }
  .bsc-fire .bsc-field input, .bsc-fire .bsc-field select, .bsc-fire .bsc-field textarea { background: rgba(255,255,255,0.07); border-color: rgba(255,255,255,0.16); }
  .bsc-fire .bsc-field input:focus, .bsc-fire .bsc-field select:focus, .bsc-fire .bsc-field textarea:focus { border-color: #fff; box-shadow: 0 0 0 4px rgba(255,255,255,0.14); }
  .bsc-fire .bsc-form-msg.is-ok { color: #fff; background: rgba(11, 27, 61, 0.55); }
  .bsc-fire .bsc-form-msg.is-err { color: #fff; background: rgba(0, 0, 0, 0.35); }
  .bsc-contact-title { margin: 14px 0 18px; font-size: clamp(28px, 3.5vw, 46px); }
  .bsc-contact-list { list-style: none; margin: 36px 0 0; padding: 0; display: grid; gap: 20px; }
  .bsc-contact-list li { display: flex; gap: 14px; align-items: flex-start; }
  .bsc-contact-list svg { margin-top: 3px; color: var(--orange); flex: none; }
  .bsc-contact-list p { margin: 4px 0 0; font-size: 14px; color: var(--text); word-break: break-word; }
  .bsc-contact-list a:hover { color: var(--orange); }

  .bsc-form {
    position: relative;
    z-index: 2;
    padding: clamp(22px, 3vw, 34px);
    border-radius: var(--radius-md);
    border: 1px solid var(--line);
    background: color-mix(in srgb, var(--bg) 55%, transparent);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    display: grid;
    gap: 14px;
  }
  .bsc-form-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
  .bsc-form-title { margin: 0; font-family: var(--font-display); font-weight: 750; font-stretch: 88%; font-size: 19px; text-transform: uppercase; }
  .bsc-form-row { display: grid; gap: 14px; }
  @media (min-width: 560px) { .bsc-form-row { grid-template-columns: 1fr 1fr; } }
  .bsc-field { display: grid; gap: 7px; }
  .bsc-field > span { font-size: 10px; font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase; color: var(--subtle); }
  .bsc-field em { font-style: normal; opacity: 0.6; margin-left: 4px; }
  .bsc-field input, .bsc-field select, .bsc-field textarea {
    width: 100%;
    padding: 14px 16px;
    border-radius: 12px;
    border: 1px solid var(--line);
    background: color-mix(in srgb, var(--panel) 70%, transparent);
    color: var(--text);
    font: inherit;
    font-size: 14px;
    outline: none;
    transition: border-color 300ms ease, background-color 300ms ease, box-shadow 300ms ease;
    resize: none;
  }
  .bsc-field input::placeholder, .bsc-field textarea::placeholder { color: var(--subtle); }
  .bsc-field input:focus, .bsc-field select:focus, .bsc-field textarea:focus {
    border-color: var(--orange);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--orange) 16%, transparent);
  }
  .bsc-field select option { background: var(--panel); color: var(--text); }
  .bsc-form-submit { width: 100%; margin-top: 6px; }
  .bsc-form-submit:disabled { opacity: 0.6; cursor: progress; }
  .bsc-form-msg { margin: 0; padding: 12px 14px; border-radius: 12px; font-size: 13px; display: flex; gap: 8px; align-items: center; animation: bscFadeUp 400ms var(--ease) both; }
  .bsc-form-msg.is-ok { background: rgba(34, 197, 94, 0.1); color: #4ade80; }
  [data-theme="light"] .bsc-form-msg.is-ok { color: #15803d; }
  .bsc-form-msg.is-err { background: rgba(239, 68, 68, 0.1); color: #f87171; }
  [data-theme="light"] .bsc-form-msg.is-err { color: #b91c1c; }

  /* Rodapé */
  .bsc-footer { padding: clamp(64px, 8vw, 104px) 0 28px; border-top: 1px solid var(--line); }
  .bsc-footer-top { display: grid; gap: 40px; grid-template-columns: 1fr 1fr; }
  @media (min-width: 900px) { .bsc-footer-top { grid-template-columns: 1.4fr 1fr 1fr 1fr; } }
  .bsc-footer-brand { grid-column: 1 / -1; }
  @media (min-width: 900px) { .bsc-footer-brand { grid-column: auto; } }
  .bsc-footer-logo { display: flex; align-items: center; gap: 10px; color: var(--text); margin-bottom: 16px; }
  .bsc-footer-logo .t-display { font-size: 26px; }
  .bsc-footer-mark { width: 38px; height: 38px; display: block; }
  .bsc-footer ul { list-style: none; margin: 16px 0 0; padding: 0; display: grid; gap: 10px; }
  .bsc-footer li button, .bsc-footer li a { font-size: 13px; color: var(--muted); text-align: left; transition: color 300ms ease; word-break: break-word; }
  .bsc-footer li button:hover, .bsc-footer li a:hover { color: var(--orange); }
  .bsc-footer-word {
    display: block;
    width: 100%;
    height: auto;
    margin-top: clamp(48px, 7vw, 96px);
    overflow: visible;
    user-select: none;
  }
  .bsc-footer-word text {
    font-family: var(--font-display);
    font-weight: 800;
    font-stretch: 78%;
    font-size: 132px;
    fill: transparent;
    stroke: var(--line-strong);
    stroke-width: 1;
    vector-effect: non-scaling-stroke;
  }
  .bsc-footer-bottom {
    margin-top: 24px;
    padding-top: 20px;
    border-top: 1px solid var(--line);
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 10px;
    font-size: 11px;
    letter-spacing: 0.08em;
    color: var(--subtle);
  }

  /* Modal */
  .bsc-modal {
    position: fixed;
    inset: 0;
    z-index: 100;
    display: grid;
    place-items: center;
    padding: 20px;
    background: rgba(4, 9, 24, 0.72);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    animation: bscFade 300ms ease both;
  }
  .bsc-modal-card { width: min(560px, 100%); max-height: calc(100vh - 40px); overflow-y: auto; animation: bscFadeUp 500ms var(--ease) both; }
  .bsc-modal-media { position: relative; height: 220px; }
  .bsc-modal-media img { width: 100%; height: 100%; object-fit: cover; filter: saturate(0.85); }
  .bsc-modal-media::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to top, var(--panel), transparent 70%); }
  .bsc-modal-n { position: absolute; right: 22px; bottom: -16px; font-size: 110px; color: rgba(255,255,255,0.14); z-index: 1; line-height: 1; }
  .bsc-modal-close { position: absolute; top: 14px; right: 14px; z-index: 2; color: #fff; background: rgba(0,0,0,0.35); }
  .bsc-modal-body { padding: 8px clamp(22px, 4vw, 36px) 32px; display: grid; gap: 14px; }
  .bsc-modal-body h3 { margin: 0; font-size: clamp(26px, 3.2vw, 36px); }
  .bsc-modal-body .t-lead { margin: 0; }
  .bsc-modal-actions { margin-top: 10px; display: flex; flex-wrap: wrap; align-items: center; gap: 20px; }

  /* WhatsApp flutuante */
  .bsc-fab {
    position: fixed;
    right: clamp(16px, 2.5vw, 28px);
    bottom: clamp(16px, 2.5vw, 28px);
    z-index: 40;
    width: 54px;
    height: 54px;
    border-radius: 999px;
    display: grid;
    place-items: center;
    color: #fff;
    background: var(--fire);
    box-shadow: 0 16px 40px -12px rgba(231, 8, 0, 0.6);
    opacity: 0;
    transform: translateY(20px) scale(0.9);
    transition: opacity 500ms ease, transform 600ms var(--ease), background-color 300ms ease;
  }
  .bsc-fab.is-in { opacity: 1; transform: none; }
  .bsc-fab:hover { filter: brightness(1.1); transform: translateY(-3px); }
`;
