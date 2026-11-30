import { useState } from "react";
import {
  CheckCircle2,
  Lock,
  Mail,
  MessageCircle,
  Moon,
  RefreshCw,
  Save,
  ShieldCheck,
  Smartphone,
  Sun,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../contexts/AuthContext";

type SettingsTab = "account" | "preferences" | "business";

export default function AdminSettings() {
  const { user } = useAuth();

  const [activeTab, setActiveTab] =
    useState<SettingsTab>("account");

  const [email, setEmail] = useState(
    user?.email || ""
  );

  const [newPassword, setNewPassword] =
    useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [whatsapp, setWhatsapp] =
    useState(
      import.meta.env.VITE_WHATSAPP_NUMBER ||
      "258873041010"
    );

  const [businessEmail, setBusinessEmail] =
    useState(
      "businesserviceconsulting@gmail.com"
    );

  const [location, setLocation] =
    useState(
      "Matola-Fomento, próximo ao Comando Provincial"
    );

  const [showSystemStatus, setShowSystemStatus] =
    useState(true);

  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  async function handlePasswordChange() {
    setMessage(null);

    if (!newPassword || !confirmPassword) {
      setMessage({
        type: "error",
        text: "Preencha os dois campos de palavra-passe.",
      });

      return;
    }

    if (newPassword.length < 6) {
      setMessage({
        type: "error",
        text: "A palavra-passe deve ter pelo menos 6 caracteres.",
      });

      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage({
        type: "error",
        text: "As palavras-passe não coincidem.",
      });

      return;
    }

    setSaving(true);

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    setSaving(false);

    if (error) {
      setMessage({
        type: "error",
        text:
          error.message ||
          "Não foi possível actualizar a palavra-passe.",
      });

      return;
    }

    setNewPassword("");
    setConfirmPassword("");

    setMessage({
      type: "success",
      text: "Palavra-passe actualizada com sucesso.",
    });
  }

  function handleSaveBusiness() {
    setSaving(true);
    setMessage(null);

    /*
      Por enquanto estas configurações são apenas locais
      ao painel.

      Na próxima etapa podemos guardar estes valores
      numa tabela `site_settings` do Supabase para que
      tenham efeito real no website público.
    */

    window.setTimeout(() => {
      setSaving(false);

      setMessage({
        type: "success",
        text: "Configurações guardadas.",
      });
    }, 500);
  }

  function handleSavePreferences() {
    localStorage.setItem(
      "bsc_admin_show_system_status",
      String(showSystemStatus)
    );

    setMessage({
      type: "success",
      text: "Preferências actualizadas.",
    });
  }

  const tabs = [
    {
      id: "account" as const,
      label: "Conta",
      description: "Acesso e segurança",
      icon: ShieldCheck,
    },
    {
      id: "preferences" as const,
      label: "Preferências",
      description: "Comportamento do painel",
      icon: Moon,
    },
    {
      id: "business" as const,
      label: "Informação BSC",
      description: "Dados comerciais",
      icon: MessageCircle,
    },
  ];

  return (
    <section className="space-y-5">

      {/* INTRO */}

      <div>
        <p className="text-[10px] uppercase tracking-[0.22em] text-orange-400 font-semibold">
          Configuração
        </p>

        <h2 className="text-2xl font-semibold tracking-tight mt-1">
          Definições
        </h2>

        <p className="text-sm text-white/40 mt-2 max-w-2xl">
          Gerencie o acesso ao painel, preferências
          administrativas e informações utilizadas
          pela operação da BSC.
        </p>
      </div>

      {/* FEEDBACK */}

      {message && (
        <div
          className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-sm ${
            message.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300"
              : "bg-red-500/10 border-red-500/20 text-red-300"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 size={17} />
          ) : (
            <RefreshCw size={17} />
          )}

          {message.text}
        </div>
      )}

      <div className="grid lg:grid-cols-[240px_1fr] gap-5">

        {/* TABS */}

        <div className="rounded-2xl border border-white/[0.07] bg-[#101722]/80 backdrop-blur-xl p-2 h-fit">

          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active =
              activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() =>
                  setActiveTab(tab.id)
                }
                className={`w-full text-left flex items-center gap-3 p-3 rounded-xl transition-all ${
                  active
                    ? "bg-orange-500/10 text-orange-300 border border-orange-500/10"
                    : "text-white/45 hover:text-white hover:bg-white/[0.035] border border-transparent"
                }`}
              >
                <Icon size={17} />

                <div>
                  <p className="text-sm font-medium">
                    {tab.label}
                  </p>

                  <p className="text-[10px] text-white/25 mt-0.5">
                    {tab.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* CONTENT */}

        <div className="rounded-2xl border border-white/[0.07] bg-[#101722]/80 backdrop-blur-xl overflow-hidden">

          {/* ACCOUNT */}

          {activeTab === "account" && (
            <div className="p-6 md:p-8 space-y-8">

              <div>
                <h3 className="text-lg font-semibold">
                  Conta administrativa
                </h3>

                <p className="text-xs text-white/35 mt-1">
                  Informações da conta utilizada
                  para aceder ao Portal Executivo.
                </p>
              </div>

              <div className="space-y-5">

                <div>
                  <label className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-white/35 mb-2">
                    <Mail size={13} />
                    Email
                  </label>

                  <input
                    value={email}
                    onChange={(e) =>
                      setEmail(e.target.value)
                    }
                    disabled
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.025] border border-white/[0.06] text-sm text-white/50 outline-none cursor-not-allowed"
                  />

                  <p className="text-[10px] text-white/20 mt-2">
                    O email da conta é gerido pelo
                    sistema de autenticação.
                  </p>
                </div>

                <div className="border-t border-white/[0.06] pt-6">

                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-9 h-9 rounded-xl bg-orange-500/10 text-orange-300 flex items-center justify-center">
                      <Lock size={16} />
                    </div>

                    <div>
                      <h4 className="text-sm font-medium">
                        Alterar palavra-passe
                      </h4>

                      <p className="text-[10px] text-white/30">
                        Actualize a credencial da
                        conta administrativa.
                      </p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">

                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-white/35">
                        Nova palavra-passe
                      </label>

                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) =>
                          setNewPassword(
                            e.target.value
                          )
                        }
                        placeholder="••••••••"
                        className="w-full mt-2 px-4 py-3 rounded-xl bg-white/[0.035] border border-white/[0.06] text-sm outline-none focus:border-orange-500/30 transition"
                      />
                    </div>

                    <div>
                      <label className="text-[10px] uppercase tracking-widest text-white/35">
                        Confirmar
                      </label>

                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) =>
                          setConfirmPassword(
                            e.target.value
                          )
                        }
                        placeholder="••••••••"
                        className="w-full mt-2 px-4 py-3 rounded-xl bg-white/[0.035] border border-white/[0.06] text-sm outline-none focus:border-orange-500/30 transition"
                      />
                    </div>

                  </div>

                  <button
                    onClick={handlePasswordChange}
                    disabled={saving}
                    className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold transition disabled:opacity-50"
                  >
                    <Lock size={14} />

                    {saving
                      ? "Actualizando..."
                      : "Actualizar palavra-passe"}
                  </button>
                </div>

              </div>
            </div>
          )}

          {/* PREFERENCES */}

          {activeTab === "preferences" && (
            <div className="p-6 md:p-8 space-y-8">

              <div>
                <h3 className="text-lg font-semibold">
                  Preferências do painel
                </h3>

                <p className="text-xs text-white/35 mt-1">
                  Personalize alguns comportamentos
                  da área administrativa.
                </p>
              </div>

              <div className="space-y-3">

                <div className="flex items-center justify-between gap-5 p-4 rounded-2xl border border-white/[0.06] bg-white/[0.02]">

                  <div className="flex items-center gap-3">

                    <div className="w-9 h-9 rounded-xl bg-white/[0.04] flex items-center justify-center text-white/60">
                      <ShieldCheck size={16} />
                    </div>

                    <div>
                      <p className="text-sm font-medium">
                        Indicador do sistema
                      </p>

                      <p className="text-[10px] text-white/30 mt-1">
                        Mostrar "Sistema operacional"
                        no cabeçalho.
                      </p>
                    </div>

                  </div>

                  <button
                    onClick={() =>
                      setShowSystemStatus(
                        !showSystemStatus
                      )
                    }
                    className={`relative w-11 h-6 rounded-full transition ${
                      showSystemStatus
                        ? "bg-orange-600"
                        : "bg-white/10"
                    }`}
                    aria-label="Alternar indicador do sistema"
                  >
                    <span
                      className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                        showSystemStatus
                          ? "left-6"
                          : "left-1"
                      }`}
                    />
                  </button>

                </div>

                <div className="flex items-center justify-between gap-5 p-4 rounded-2xl border border-white/[0.06] bg-white/[0.02]">

                  <div className="flex items-center gap-3">

                    <div className="w-9 h-9 rounded-xl bg-white/[0.04] flex items-center justify-center text-white/60">
                      <Moon size={16} />
                    </div>

                    <div>
                      <p className="text-sm font-medium">
                        Interface
                      </p>

                      <p className="text-[10px] text-white/30 mt-1">
                        O Portal Executivo utiliza
                        actualmente o modo escuro.
                      </p>
                    </div>

                  </div>

                  <span className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.06] text-[10px] text-white/40">
                    <Moon size={12} />
                    Escuro
                  </span>

                </div>

              </div>

              <button
                onClick={handleSavePreferences}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold transition"
              >
                <Save size={14} />
                Guardar preferências
              </button>

            </div>
          )}

          {/* BUSINESS */}

          {activeTab === "business" && (
            <div className="p-6 md:p-8 space-y-8">

              <div>
                <h3 className="text-lg font-semibold">
                  Informação da BSC
                </h3>

                <p className="text-xs text-white/35 mt-1">
                  Dados comerciais utilizados nos
                  canais digitais da empresa.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-5">

                <div>
                  <label className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-white/35 mb-2">
                    <MessageCircle size={13} />
                    WhatsApp
                  </label>

                  <input
                    value={whatsapp}
                    onChange={(e) =>
                      setWhatsapp(e.target.value)
                    }
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.035] border border-white/[0.06] text-sm outline-none focus:border-orange-500/30 transition"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-white/35 mb-2">
                    <Mail size={13} />
                    Email institucional
                  </label>

                  <input
                    value={businessEmail}
                    onChange={(e) =>
                      setBusinessEmail(
                        e.target.value
                      )
                    }
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.035] border border-white/[0.06] text-sm outline-none focus:border-orange-500/30 transition"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="text-[10px] uppercase tracking-widest text-white/35 mb-2 block">
                    Localização
                  </label>

                  <input
                    value={location}
                    onChange={(e) =>
                      setLocation(e.target.value)
                    }
                    className="w-full px-4 py-3 rounded-xl bg-white/[0.035] border border-white/[0.06] text-sm outline-none focus:border-orange-500/30 transition"
                  />
                </div>

              </div>

              <div className="p-4 rounded-2xl bg-amber-500/[0.06] border border-amber-500/10">

                <div className="flex gap-3">

                  <Smartphone
                    size={17}
                    className="text-amber-300 shrink-0 mt-0.5"
                  />

                  <div>
                    <p className="text-xs font-medium text-amber-200">
                      Configuração em modo local
                    </p>

                    <p className="text-[10px] text-amber-200/45 mt-1 leading-relaxed">
                      Estes campos estão preparados
                      para a futura integração com o
                      Supabase. Actualmente, alterar
                      estes valores nesta interface não
                      modifica automaticamente o
                      website público.
                    </p>
                  </div>

                </div>

              </div>

              <button
                onClick={handleSaveBusiness}
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold transition disabled:opacity-50"
              >
                <Save size={14} />

                {saving
                  ? "A guardar..."
                  : "Guardar informação"}
              </button>

            </div>
          )}

        </div>
      </div>
    </section>
  );
}