import { useEffect, useMemo, useState } from "react";

import {
  Check,
  X,
  PhoneCall,
  Search,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  UserRound,
  StickyNote,
  Download,
  Save,
  Mail,
  Briefcase,
  Building2,
  CircleDollarSign,
  Tag,
  CalendarDays,
  RefreshCw,
} from "lucide-react";

import {
  supabase,
  type Lead,
  type LeadStatus,
  type AdminNote,
} from "../lib/supabase";

import { useAuth } from "../contexts/AuthContext";

interface LeadsListProps {
  filterStatus?: "all" | LeadStatus;
  searchQuery?: string;
  onUpdate?: () => void;
}

const PAGE_SIZE = 8;

function toWhatsAppNumber(phone: string) {
  let digits = phone.replace(/\D/g, "");

  if (digits.startsWith("258")) {
    return digits;
  }

  if (digits.startsWith("0")) {
    digits = digits.substring(1);
  }

  return `258${digits}`;
}

function statusLabel(status: string) {
  switch (status) {
    case "new":
      return "Novo";
    case "contacted":
      return "Contactado";
    case "converted":
      return "Convertido";
    case "closed":
      return "Fechado";
    default:
      return status;
  }
}

function statusClass(status: string) {
  switch (status) {
    case "new":
      return "bg-orange-500/10 text-orange-300 border-orange-500/20";

    case "contacted":
      return "bg-yellow-500/10 text-yellow-300 border-yellow-500/20";

    case "converted":
      return "bg-emerald-500/10 text-emerald-300 border-emerald-500/20";

    case "closed":
      return "bg-white/5 text-white/40 border-white/10";

    default:
      return "bg-white/5 text-white/40 border-white/10";
  }
}

function priorityLabel(priority: string) {
  switch (priority) {
    case "urgent":
      return "Urgente";
    case "high":
      return "Alta";
    case "medium":
      return "Média";
    case "low":
      return "Baixa";
    default:
      return priority || "Normal";
  }
}

function priorityClass(priority: string) {
  switch (priority) {
    case "urgent":
      return "text-red-300 bg-red-500/10 border-red-500/20";

    case "high":
      return "text-orange-300 bg-orange-500/10 border-orange-500/20";

    case "medium":
      return "text-yellow-300 bg-yellow-500/10 border-yellow-500/20";

    case "low":
      return "text-white/40 bg-white/5 border-white/10";

    default:
      return "text-white/40 bg-white/5 border-white/10";
  }
}

function formatCurrency(value: number | null) {
  if (value === null || value === undefined) {
    return "—";
  }

  return `${new Intl.NumberFormat("pt-MZ").format(value)} MT`;
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("pt-MZ", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export default function LeadsList({
  filterStatus = "all",
  searchQuery = "",
  onUpdate,
}: LeadsListProps) {
  const { user } = useAuth();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  const [page, setPage] = useState(1);

  const [selectedLead, setSelectedLead] =
    useState<Lead | null>(null);

  const [notes, setNotes] = useState<AdminNote[]>([]);
  const [newNote, setNewNote] = useState("");

  const [noteLoading, setNoteLoading] = useState(false);
  const [savingLead, setSavingLead] = useState(false);

  const loadLeads = async () => {
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from("leads")
        .select("*")
        .order("created_at", {
          ascending: false,
        });

      if (error) throw error;

      setLeads((data || []) as Lead[]);
    } catch (error) {
      console.error(
        "Erro ao carregar leads:",
        error
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeads();
  }, []);

  const filteredLeads = useMemo(() => {
    const query = searchQuery
      .trim()
      .toLowerCase();

    return leads.filter((lead) => {
      const matchesStatus =
        filterStatus === "all" ||
        lead.status === filterStatus;

      if (!matchesStatus) return false;

      if (!query) return true;

      return (
        lead.full_name
          ?.toLowerCase()
          .includes(query) ||
        lead.email
          ?.toLowerCase()
          .includes(query) ||
        lead.phone
          ?.toLowerCase()
          .includes(query) ||
        lead.need
          ?.toLowerCase()
          .includes(query) ||
        lead.profession
          ?.toLowerCase()
          .includes(query) ||
        lead.employer
          ?.toLowerCase()
          .includes(query)
      );
    });
  }, [
    leads,
    filterStatus,
    searchQuery,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredLeads.length / PAGE_SIZE
    )
  );

  const visibleLeads =
    filteredLeads.slice(
      (page - 1) * PAGE_SIZE,
      page * PAGE_SIZE
    );

  useEffect(() => {
    setPage(1);
  }, [filterStatus, searchQuery]);

  const updateLead = async (
    id: string,
    changes: Partial<Lead>
  ) => {
    setSavingLead(true);

    try {
      const { error } = await supabase
        .from("leads")
        .update({
          ...changes,
          updated_at:
            new Date().toISOString(),
        })
        .eq("id", id);

      if (error) throw error;

      await loadLeads();
      onUpdate?.();

      if (selectedLead?.id === id) {
        setSelectedLead((prev) =>
          prev
            ? {
                ...prev,
                ...changes,
                updated_at:
                  new Date().toISOString(),
              }
            : null
        );
      }
    } catch (error) {
      console.error(
        "Erro ao actualizar lead:",
        error
      );
    } finally {
      setSavingLead(false);
    }
  };

  const openLead = async (lead: Lead) => {
    setSelectedLead(lead);

    const { data, error } = await supabase
      .from("admin_notes")
      .select("*")
      .eq("lead_id", lead.id)
      .order("created_at", {
        ascending: false,
      });

    if (error) {
      console.error(
        "Erro ao carregar notas:",
        error
      );

      setNotes([]);
      return;
    }

    setNotes(
      (data || []) as AdminNote[]
    );
  };

  const addNote = async () => {
    if (
      !selectedLead ||
      !user ||
      !newNote.trim()
    ) {
      return;
    }

    setNoteLoading(true);

    try {
      const { data, error } =
        await supabase
          .from("admin_notes")
          .insert({
            lead_id: selectedLead.id,
            user_id: user.id,
            note: newNote.trim(),
          })
          .select()
          .single();

      if (error) throw error;

      setNotes((prev) => [
        data as AdminNote,
        ...prev,
      ]);

      setNewNote("");
    } catch (error) {
      console.error(
        "Erro ao adicionar nota:",
        error
      );
    } finally {
      setNoteLoading(false);
    }
  };

  const exportCSV = () => {
    const headers = [
      "Nome",
      "Telefone",
      "Email",
      "Necessidade",
      "Profissão",
      "Entidade",
      "Salário Líquido",
      "Perfil",
      "Prioridade",
      "Estado",
      "Origem",
      "Promotor",
      "Data",
    ];

    const rows = filteredLeads.map(
      (lead) => [
        lead.full_name,
        lead.phone || "",
        lead.email || "",
        lead.need || "",
        lead.profession || "",
        lead.employer || "",
        lead.net_salary ?? "",
        lead.profile_tag || "",
        priorityLabel(
          lead.priority
        ),
        statusLabel(
          lead.status
        ),
        lead.source || "",
        lead.promoter_id || "",
        formatDate(
          lead.created_at
        ),
      ]
    );

    const csv = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row
          .map(
            (value) =>
              `"${String(
                value ?? ""
              ).replace(
                /"/g,
                '""'
              )}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob(
      ["\ufeff" + csv],
      {
        type:
          "text/csv;charset=utf-8;",
      }
    );

    const url =
      URL.createObjectURL(blob);

    const link =
      document.createElement("a");

    link.href = url;

    link.download =
      `bsc-leads-${new Date()
        .toISOString()
        .slice(0, 10)}.csv`;

    link.click();

    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-white/35">
        <RefreshCw
          size={20}
          className="mx-auto mb-3 animate-spin"
        />
        Carregando leads...
      </div>
    );
  }

  return (
    <>
      {/* HEADER */}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">
              Leads
            </h2>

            <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] text-white/35">
              {filteredLeads.length}
            </span>
          </div>

          <p className="text-xs text-white/30 mt-1">
            Gestão e acompanhamento comercial.
          </p>
        </div>

        <button
          onClick={exportCSV}
          className="
            inline-flex
            items-center
            justify-center
            gap-2
            px-4
            py-2.5
            rounded-xl
            bg-orange-500
            text-white
            text-xs
            font-medium
            hover:bg-orange-400
            transition
          "
        >
          <Download size={15} />
          Exportar CSV
        </button>
      </div>

      {/* TABLE */}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">

          <thead>
            <tr className="border-b border-white/[0.06] text-left">
              <th className="px-5 py-4 text-[10px] uppercase tracking-wider text-white/25 font-medium">
                Lead
              </th>

              <th className="px-5 py-4 text-[10px] uppercase tracking-wider text-white/25 font-medium">
                Necessidade
              </th>

              <th className="px-5 py-4 text-[10px] uppercase tracking-wider text-white/25 font-medium">
                Prioridade
              </th>

              <th className="px-5 py-4 text-[10px] uppercase tracking-wider text-white/25 font-medium">
                Estado
              </th>

              <th className="px-5 py-4 text-right text-[10px] uppercase tracking-wider text-white/25 font-medium">
                Acções
              </th>
            </tr>
          </thead>

          <tbody>
            {visibleLeads.map((lead) => (
              <tr
                key={lead.id}
                className="
                  border-b
                  border-white/[0.04]
                  hover:bg-white/[0.018]
                  transition
                "
              >

                {/* LEAD */}

                <td className="px-5 py-4">
                  <button
                    onClick={() =>
                      openLead(lead)
                    }
                    className="text-left"
                  >
                    <div className="flex items-center gap-3">

                      <div className="
                        w-9
                        h-9
                        rounded-xl
                        bg-gradient-to-br
                        from-orange-500/20
                        to-pink-500/10
                        border
                        border-orange-500/10
                        flex
                        items-center
                        justify-center
                      ">
                        <UserRound
                          size={16}
                          className="text-orange-300"
                        />
                      </div>

                      <div>
                        <p className="font-medium text-white/85">
                          {lead.full_name}
                        </p>

                        <p className="text-[10px] text-white/30 mt-0.5">
                          {lead.phone || "Sem telefone"}
                        </p>
                      </div>

                    </div>
                  </button>
                </td>

                {/* NEED */}

                <td className="px-5 py-4">
                  <span className="text-xs text-white/55">
                    {lead.need || "Não especificada"}
                  </span>
                </td>

                {/* PRIORITY */}

                <td className="px-5 py-4">
                  <span
                    className={`
                      inline-flex
                      px-2.5
                      py-1
                      rounded-full
                      border
                      text-[10px]
                      font-medium
                      ${priorityClass(
                        lead.priority
                      )}
                    `}
                  >
                    {priorityLabel(
                      lead.priority
                    )}
                  </span>
                </td>

                {/* STATUS */}

                <td className="px-5 py-4">

                  <select
                    value={lead.status}
                    onChange={(e) =>
                      updateLead(
                        lead.id,
                        {
                          status:
                            e.target
                              .value as LeadStatus,
                        }
                      )
                    }
                    className={`
                      px-2.5
                      py-1.5
                      rounded-full
                      border
                      text-[10px]
                      font-medium
                      bg-transparent
                      outline-none
                      ${statusClass(
                        lead.status
                      )}
                    `}
                  >
                    <option
                      value="new"
                      className="bg-[#101722]"
                    >
                      Novo
                    </option>

                    <option
                      value="contacted"
                      className="bg-[#101722]"
                    >
                      Contactado
                    </option>

                    <option
                      value="converted"
                      className="bg-[#101722]"
                    >
                      Convertido
                    </option>

                    <option
                      value="closed"
                      className="bg-[#101722]"
                    >
                      Fechado
                    </option>
                  </select>

                </td>

                {/* ACTIONS */}

                <td className="px-5 py-4">

                  <div className="flex justify-end gap-1.5">

                    {lead.phone && (
                      <>
                        <a
                          href={`tel:${lead.phone}`}
                          className="
                            p-2
                            rounded-lg
                            bg-white/[0.04]
                            border
                            border-white/[0.05]
                            text-white/35
                            hover:text-white
                            hover:bg-white/[0.08]
                            transition
                          "
                          title="Ligar"
                        >
                          <PhoneCall
                            size={15}
                          />
                        </a>

                        <a
                          href={`https://wa.me/${toWhatsAppNumber(
                            lead.phone
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="
                            p-2
                            rounded-lg
                            bg-emerald-500/5
                            border
                            border-emerald-500/10
                            text-emerald-400
                            hover:bg-emerald-500/10
                            transition
                          "
                          title="WhatsApp"
                        >
                          <MessageCircle
                            size={15}
                          />
                        </a>
                      </>
                    )}

                    <button
                      onClick={() =>
                        openLead(lead)
                      }
                      className="
                        p-2
                        rounded-lg
                        bg-orange-500/5
                        border
                        border-orange-500/10
                        text-orange-400
                        hover:bg-orange-500/10
                        transition
                      "
                      title="Abrir ficha"
                    >
                      <StickyNote
                        size={15}
                      />
                    </button>

                  </div>

                </td>

              </tr>
            ))}

            {!visibleLeads.length && (
              <tr>
                <td
                  colSpan={5}
                  className="p-14 text-center"
                >
                  <UsersEmpty />
                </td>
              </tr>
            )}
          </tbody>

        </table>
      </div>

      {/* PAGINATION */}

      <div className="flex items-center justify-between mt-4 px-1">

        <span className="text-[11px] text-white/25">
          Página {page} de {totalPages}
        </span>

        <div className="flex gap-1.5">

          <button
            disabled={page === 1}
            onClick={() =>
              setPage((p) =>
                Math.max(1, p - 1)
              )
            }
            className="
              p-2
              rounded-lg
              border
              border-white/[0.06]
              bg-white/[0.02]
              disabled:opacity-20
              hover:bg-white/[0.06]
            "
          >
            <ChevronLeft size={16} />
          </button>

          <button
            disabled={
              page === totalPages
            }
            onClick={() =>
              setPage((p) =>
                Math.min(
                  totalPages,
                  p + 1
                )
              )
            }
            className="
              p-2
              rounded-lg
              border
              border-white/[0.06]
              bg-white/[0.02]
              disabled:opacity-20
              hover:bg-white/[0.06]
            "
          >
            <ChevronRight size={16} />
          </button>

        </div>

      </div>

      {/* =====================================================
          LEAD DETAILS
      ====================================================== */}

      {selectedLead && (
        <div className="
          fixed
          inset-0
          z-[100]
          bg-black/70
          backdrop-blur-md
          flex
          items-center
          justify-center
          p-4
        ">

          <div className="
            bg-[#0d141f]
            border
            border-white/[0.08]
            rounded-3xl
            shadow-2xl
            w-full
            max-w-3xl
            max-h-[92vh]
            overflow-y-auto
          ">

            {/* MODAL HEADER */}

            <div className="
              sticky
              top-0
              z-10
              flex
              items-center
              justify-between
              p-5
              border-b
              border-white/[0.06]
              bg-[#0d141f]/95
              backdrop-blur-xl
            ">

              <div>
                <div className="flex items-center gap-2">

                  <h3 className="font-semibold text-xl">
                    {selectedLead.full_name}
                  </h3>

                  <span
                    className={`
                      px-2
                      py-1
                      rounded-full
                      border
                      text-[9px]
                      ${statusClass(
                        selectedLead.status
                      )}
                    `}
                  >
                    {statusLabel(
                      selectedLead.status
                    )}
                  </span>

                </div>

                <p className="text-xs text-white/30 mt-1">
                  Lead criado em{" "}
                  {formatDate(
                    selectedLead.created_at
                  )}
                </p>
              </div>

              <button
                onClick={() =>
                  setSelectedLead(null)
                }
                className="
                  p-2
                  rounded-xl
                  bg-white/[0.04]
                  hover:bg-white/[0.08]
                  text-white/40
                  hover:text-white
                "
              >
                <X size={18} />
              </button>

            </div>

            <div className="p-5 space-y-6">

              {/* CONTACT INFO */}

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">

                <InfoCard
                  icon={PhoneCall}
                  label="Telefone"
                  value={
                    selectedLead.phone ||
                    "Não informado"
                  }
                />

                <InfoCard
                  icon={Mail}
                  label="Email"
                  value={
                    selectedLead.email ||
                    "Não informado"
                  }
                />

                <InfoCard
                  icon={CircleDollarSign}
                  label="Salário líquido"
                  value={formatCurrency(
                    selectedLead.net_salary
                  )}
                />

                <InfoCard
                  icon={Briefcase}
                  label="Profissão"
                  value={
                    selectedLead.profession ||
                    "Não informado"
                  }
                />

                <InfoCard
                  icon={Building2}
                  label="Entidade"
                  value={
                    selectedLead.employer ||
                    "Não informado"
                  }
                />

                <InfoCard
                  icon={Tag}
                  label="Perfil"
                  value={
                    selectedLead.profile_tag ||
                    "Não definido"
                  }
                />

              </div>

              {/* NEED */}

              <div>
                <label className="text-[10px] uppercase tracking-wider text-white/25">
                  Necessidade
                </label>

                <div className="
                  mt-2
                  rounded-xl
                  bg-white/[0.025]
                  border
                  border-white/[0.06]
                  p-4
                  text-sm
                  text-white/65
                ">
                  {selectedLead.need ||
                    "Nenhuma necessidade registada."}
                </div>
              </div>

              {/* ORIGINAL NOTES */}

              {selectedLead.notes && (
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-white/25">
                    Observação do lead
                  </label>

                  <div className="
                    mt-2
                    rounded-xl
                    bg-white/[0.025]
                    border
                    border-white/[0.06]
                    p-4
                    text-sm
                    text-white/55
                  ">
                    {selectedLead.notes}
                  </div>
                </div>
              )}

              {/* STATUS + PRIORITY */}

              <div className="grid sm:grid-cols-2 gap-4">

                <div>
                  <label className="block text-xs text-white/40 mb-2">
                    Estado
                  </label>

                  <select
                    value={
                      selectedLead.status
                    }
                    onChange={(e) =>
                      updateLead(
                        selectedLead.id,
                        {
                          status:
                            e.target
                              .value as LeadStatus,
                        }
                      )
                    }
                    disabled={savingLead}
                    className="
                      w-full
                      px-3
                      py-2.5
                      rounded-xl
                      bg-white/[0.035]
                      border
                      border-white/[0.07]
                      text-sm
                      text-white/70
                      outline-none
                    "
                  >
                    <option
                      value="new"
                      className="bg-[#101722]"
                    >
                      Novo
                    </option>

                    <option
                      value="contacted"
                      className="bg-[#101722]"
                    >
                      Contactado
                    </option>

                    <option
                      value="converted"
                      className="bg-[#101722]"
                    >
                      Convertido
                    </option>

                    <option
                      value="closed"
                      className="bg-[#101722]"
                    >
                      Fechado
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-white/40 mb-2">
                    Prioridade
                  </label>

                  <select
                    value={
                      selectedLead.priority
                    }
                    onChange={(e) =>
                      updateLead(
                        selectedLead.id,
                        {
                          priority:
                            e.target.value,
                        }
                      )
                    }
                    disabled={savingLead}
                    className="
                      w-full
                      px-3
                      py-2.5
                      rounded-xl
                      bg-white/[0.035]
                      border
                      border-white/[0.07]
                      text-sm
                      text-white/70
                      outline-none
                    "
                  >
                    <option
                      value="low"
                      className="bg-[#101722]"
                    >
                      Baixa
                    </option>

                    <option
                      value="medium"
                      className="bg-[#101722]"
                    >
                      Média
                    </option>

                    <option
                      value="high"
                      className="bg-[#101722]"
                    >
                      Alta
                    </option>

                    <option
                      value="urgent"
                      className="bg-[#101722]"
                    >
                      Urgente
                    </option>
                  </select>
                </div>

              </div>

              {/* QUICK ACTIONS */}

              <div className="flex flex-wrap gap-2">

                {selectedLead.phone && (
                  <a
                    href={`tel:${selectedLead.phone}`}
                    className="
                      flex
                      items-center
                      gap-2
                      px-3
                      py-2
                      rounded-xl
                      bg-white/[0.04]
                      border
                      border-white/[0.06]
                      text-xs
                      text-white/55
                      hover:text-white
                    "
                  >
                    <PhoneCall size={14} />
                    Ligar
                  </a>
                )}

                {selectedLead.phone && (
                  <a
                    href={`https://wa.me/${toWhatsAppNumber(
                      selectedLead.phone
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="
                      flex
                      items-center
                      gap-2
                      px-3
                      py-2
                      rounded-xl
                      bg-emerald-500/10
                      border
                      border-emerald-500/10
                      text-xs
                      text-emerald-300
                    "
                  >
                    <MessageCircle
                      size={14}
                    />
                    WhatsApp
                  </a>
                )}

                {selectedLead.email && (
                  <a
                    href={`mailto:${selectedLead.email}`}
                    className="
                      flex
                      items-center
                      gap-2
                      px-3
                      py-2
                      rounded-xl
                      bg-white/[0.04]
                      border
                      border-white/[0.06]
                      text-xs
                      text-white/55
                    "
                  >
                    <Mail size={14} />
                    Email
                  </a>
                )}

              </div>

              {/* INTERNAL NOTES */}

              <div className="
                border-t
                border-white/[0.06]
                pt-6
              ">

                <label className="
                  flex
                  items-center
                  gap-2
                  text-sm
                  font-medium
                  mb-3
                ">
                  <StickyNote
                    size={16}
                    className="text-orange-400"
                  />
                  Notas internas
                </label>

                <div className="flex flex-col gap-2">

                  <textarea
                    value={newNote}
                    onChange={(e) =>
                      setNewNote(
                        e.target.value
                      )
                    }
                    placeholder="Registar contacto, observação ou próximo passo..."
                    rows={3}
                    className="
                      w-full
                      px-3
                      py-3
                      rounded-xl
                      bg-white/[0.025]
                      border
                      border-white/[0.07]
                      text-sm
                      text-white
                      placeholder:text-white/20
                      outline-none
                      focus:border-orange-500/30
                      resize-none
                    "
                  />

                  <button
                    onClick={addNote}
                    disabled={
                      noteLoading ||
                      !newNote.trim()
                    }
                    className="
                      self-end
                      flex
                      items-center
                      gap-2
                      px-4
                      py-2.5
                      rounded-xl
                      bg-orange-500
                      text-white
                      text-xs
                      disabled:opacity-30
                    "
                  >
                    <Save size={14} />
                    {noteLoading
                      ? "A guardar..."
                      : "Adicionar nota"}
                  </button>

                </div>

                <div className="mt-4 space-y-2">

                  {notes.map((note) => (
                    <div
                      key={note.id}
                      className="
                        rounded-xl
                        bg-white/[0.025]
                        border
                        border-white/[0.05]
                        p-3
                      "
                    >
                      <p className="text-xs text-white/60 leading-relaxed">
                        {note.note}
                      </p>

                      <div className="flex items-center gap-2 mt-2 text-[9px] text-white/20">
                        <CalendarDays size={11} />

                        {new Date(
                          note.created_at
                        ).toLocaleString(
                          "pt-MZ"
                        )}
                      </div>
                    </div>
                  ))}

                  {!notes.length && (
                    <p className="text-xs text-white/20">
                      Ainda não existem notas internas.
                    </p>
                  )}

                </div>

              </div>

            </div>
          </div>
        </div>
      )}
    </>
  );
}

function InfoCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof UserRound;
  label: string;
  value: string;
}) {
  return (
    <div className="
      rounded-xl
      bg-white/[0.025]
      border
      border-white/[0.06]
      p-3
    ">
      <div className="flex items-center gap-2 text-white/25">
        <Icon size={13} />
        <span className="text-[9px] uppercase tracking-wider">
          {label}
        </span>
      </div>

      <p className="text-xs text-white/65 mt-2 truncate">
        {value}
      </p>
    </div>
  );
}

function UsersEmpty() {
  return (
    <div>
      <Search
        size={24}
        className="mx-auto text-white/10"
      />

      <p className="text-xs text-white/30 mt-3">
        Nenhum lead encontrado.
      </p>

      <p className="text-[10px] text-white/15 mt-1">
        Tenta alterar os filtros ou a pesquisa.
      </p>
    </div>
  );
}