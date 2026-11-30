import {
  useEffect,
  useState,
} from "react";

import {
  Briefcase,
  Trash2,
  Plus,
  RefreshCw,
} from "lucide-react";

import {
  supabase,
  type CaseStudy,
} from "../lib/supabase";

export default function AdminCases() {
  const [cases, setCases] =
    useState<CaseStudy[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [form, setForm] =
    useState({
      title: "",
      description: "",
    });

  const loadCases = async () => {
    setLoading(true);

    const { data, error } =
      await supabase
        .from("cases")
        .select("*")
        .order("created_at", {
          ascending: false,
        });

    if (error) {
      console.error(
        "Erro ao carregar casos:",
        error
      );
    } else {
      setCases(
        (data || []) as CaseStudy[]
      );
    }

    setLoading(false);
  };

  useEffect(() => {
    loadCases();
  }, []);

  const handleSubmit = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    if (
      !form.title.trim() ||
      !form.description.trim()
    ) {
      return;
    }

    setSaving(true);

    try {
      const { error } =
        await supabase
          .from("cases")
          .insert({
            title: form.title.trim(),
            description:
              form.description.trim(),
          });

      if (error) throw error;

      setForm({
        title: "",
        description: "",
      });

      await loadCases();

    } catch (error) {
      console.error(
        "Erro ao criar caso:",
        error
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (
    id: string
  ) => {
    if (
      !window.confirm(
        "Eliminar este caso?"
      )
    ) {
      return;
    }

    const { error } =
      await supabase
        .from("cases")
        .delete()
        .eq("id", id);

    if (error) {
      console.error(
        "Erro ao eliminar:",
        error
      );
      return;
    }

    await loadCases();
  };

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div>
        <p className="text-[10px] uppercase tracking-[0.18em] text-orange-400/70">
          CONTEÚDO
        </p>

        <h2 className="text-xl font-semibold mt-1">
          Estudos de Caso
        </h2>

        <p className="text-xs text-white/30 mt-1">
          Gere os casos apresentados pela BSC.
        </p>
      </div>

      {/* FORM */}

      <form
        onSubmit={handleSubmit}
        className="
          rounded-2xl
          border
          border-white/[0.06]
          bg-white/[0.02]
          p-5
          space-y-4
        "
      >

        <div className="flex items-center gap-2">
          <Briefcase
            size={17}
            className="text-orange-400"
          />

          <h3 className="text-sm font-medium">
            Adicionar caso
          </h3>
        </div>

        <input
          name="title"
          placeholder="Título do caso"
          value={form.title}
          onChange={(e) =>
            setForm((prev) => ({
              ...prev,
              title: e.target.value,
            }))
          }
          className="
            w-full
            px-3
            py-3
            rounded-xl
            border
            border-white/[0.07]
            bg-white/[0.025]
            text-sm
            text-white
            placeholder:text-white/20
            outline-none
            focus:border-orange-500/30
          "
        />

        <textarea
          name="description"
          placeholder="Descrição do caso"
          rows={5}
          value={form.description}
          onChange={(e) =>
            setForm((prev) => ({
              ...prev,
              description:
                e.target.value,
            }))
          }
          className="
            w-full
            px-3
            py-3
            rounded-xl
            border
            border-white/[0.07]
            bg-white/[0.025]
            text-sm
            text-white
            placeholder:text-white/20
            outline-none
            focus:border-orange-500/30
            resize-y
          "
        />

        <button
          type="submit"
          disabled={saving}
          className="
            inline-flex
            items-center
            gap-2
            px-4
            py-2.5
            rounded-xl
            bg-orange-500
            hover:bg-orange-400
            text-white
            text-xs
            font-medium
            disabled:opacity-40
          "
        >
          {saving ? (
            <RefreshCw
              size={14}
              className="animate-spin"
            />
          ) : (
            <Plus size={14} />
          )}

          {saving
            ? "A adicionar..."
            : "Adicionar caso"}
        </button>

      </form>

      {/* CASES */}

      {loading ? (
        <div className="py-10 text-center">
          <RefreshCw
            size={18}
            className="mx-auto animate-spin text-white/20"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">

          {cases.map((item) => (
            <div
              key={item.id}
              className="
                relative
                rounded-2xl
                border
                border-white/[0.06]
                bg-white/[0.02]
                p-5
                group
              "
            >

              <button
                onClick={() =>
                  handleDelete(
                    item.id
                  )
                }
                className="
                  absolute
                  top-4
                  right-4
                  p-2
                  rounded-lg
                  text-white/20
                  hover:text-red-300
                  hover:bg-red-500/10
                  opacity-0
                  group-hover:opacity-100
                  transition
                "
              >
                <Trash2 size={14} />
              </button>

              <div className="
                w-9
                h-9
                rounded-xl
                bg-orange-500/10
                border
                border-orange-500/10
                flex
                items-center
                justify-center
                mb-4
              ">
                <Briefcase
                  size={16}
                  className="text-orange-400"
                />
              </div>

              <h3 className="font-medium text-white/80 pr-8">
                {item.title}
              </h3>

              <p className="text-xs text-white/35 mt-2 leading-relaxed">
                {item.description}
              </p>

              {item.created_at && (
                <p className="text-[9px] text-white/15 mt-4">
                  {new Date(
                    item.created_at
                  ).toLocaleDateString(
                    "pt-MZ"
                  )}
                </p>
              )}

            </div>
          ))}

          {!cases.length && (
            <div className="
              md:col-span-2
              py-12
              text-center
              text-xs
              text-white/20
            ">
              Ainda não existem casos publicados.
            </div>
          )}

        </div>
      )}

    </div>
  );
}