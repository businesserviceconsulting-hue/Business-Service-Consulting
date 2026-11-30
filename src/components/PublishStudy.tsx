import { useEffect, useState } from "react";

import {
  BookOpen,
  Plus,
  Trash2,
  RefreshCw,
} from "lucide-react";

import {
  supabase,
  type Study,
} from "../lib/supabase";

export default function PublishStudy() {
  const [title, setTitle] =
    useState("");

  const [content, setContent] =
    useState("");

  const [studies, setStudies] =
    useState<Study[]>([]);

  const [loading, setLoading] =
    useState(false);

  const [loadingStudies, setLoadingStudies] =
    useState(true);

  const [message, setMessage] =
    useState("");

  const loadStudies = async () => {
    setLoadingStudies(true);

    const { data, error } =
      await supabase
        .from("studies")
        .select("*")
        .order("created_at", {
          ascending: false,
        });

    if (error) {
      console.error(
        "Erro ao carregar estudos:",
        error
      );
    } else {
      setStudies(
        (data || []) as Study[]
      );
    }

    setLoadingStudies(false);
  };

  useEffect(() => {
    loadStudies();
  }, []);

  const handleSubmit = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    if (
      !title.trim() ||
      !content.trim()
    ) {
      setMessage(
        "Título e conteúdo são obrigatórios."
      );

      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const { error } =
        await supabase
          .from("studies")
          .insert({
            title: title.trim(),
            content: content.trim(),
            created_at:
              new Date().toISOString(),
          });

      if (error) throw error;

      setMessage(
        "Estudo publicado com sucesso."
      );

      setTitle("");
      setContent("");

      await loadStudies();

    } catch (error) {
      console.error(error);

      setMessage(
        "Erro ao publicar estudo."
      );
    } finally {
      setLoading(false);
    }
  };

  const deleteStudy = async (
    id: string
  ) => {
    if (
      !window.confirm(
        "Eliminar este estudo?"
      )
    ) {
      return;
    }

    const { error } =
      await supabase
        .from("studies")
        .delete()
        .eq("id", id);

    if (error) {
      console.error(error);
      return;
    }

    await loadStudies();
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
          Crie e publique conteúdos institucionais.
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
          <BookOpen
            size={17}
            className="text-orange-400"
          />

          <h3 className="text-sm font-medium">
            Novo estudo
          </h3>
        </div>

        {message && (
          <div className="
            rounded-xl
            px-3
            py-2.5
            text-xs
            bg-orange-500/10
            border
            border-orange-500/10
            text-orange-300
          ">
            {message}
          </div>
        )}

        <div>
          <label className="block text-xs text-white/40 mb-2">
            Título
          </label>

          <input
            type="text"
            value={title}
            onChange={(e) =>
              setTitle(e.target.value)
            }
            placeholder="Ex.: Como apoiámos uma PME..."
            className="
              w-full
              rounded-xl
              border
              border-white/[0.07]
              bg-white/[0.025]
              px-3
              py-3
              text-sm
              text-white
              placeholder:text-white/20
              outline-none
              focus:border-orange-500/30
            "
          />
        </div>

        <div>
          <label className="block text-xs text-white/40 mb-2">
            Conteúdo
          </label>

          <textarea
            rows={7}
            value={content}
            onChange={(e) =>
              setContent(
                e.target.value
              )
            }
            placeholder="Escreva o conteúdo do estudo..."
            className="
              w-full
              rounded-xl
              border
              border-white/[0.07]
              bg-white/[0.025]
              px-3
              py-3
              text-sm
              text-white
              placeholder:text-white/20
              outline-none
              focus:border-orange-500/30
              resize-y
            "
          />
        </div>

        <button
          type="submit"
          disabled={loading}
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
          {loading ? (
            <RefreshCw
              size={14}
              className="animate-spin"
            />
          ) : (
            <Plus size={14} />
          )}

          {loading
            ? "Publicando..."
            : "Publicar estudo"}
        </button>

      </form>

      {/* EXISTING */}

      <div>
        <h3 className="text-sm font-medium mb-3">
          Publicados
        </h3>

        {loadingStudies ? (
          <p className="text-xs text-white/25">
            Carregando...
          </p>
        ) : (
          <div className="space-y-2">

            {studies.map((study) => (
              <div
                key={study.id}
                className="
                  flex
                  items-center
                  justify-between
                  gap-4
                  rounded-xl
                  border
                  border-white/[0.06]
                  bg-white/[0.02]
                  p-4
                "
              >

                <div className="min-w-0">
                  <p className="text-sm font-medium text-white/75 truncate">
                    {study.title}
                  </p>

                  <p className="text-[10px] text-white/25 mt-1">
                    {study.created_at
                      ? new Date(
                          study.created_at
                        ).toLocaleDateString(
                          "pt-MZ"
                        )
                      : ""}
                  </p>
                </div>

                <button
                  onClick={() =>
                    deleteStudy(
                      study.id
                    )
                  }
                  className="
                    shrink-0
                    p-2
                    rounded-lg
                    text-white/25
                    hover:text-red-300
                    hover:bg-red-500/10
                  "
                >
                  <Trash2 size={15} />
                </button>

              </div>
            ))}

            {!studies.length && (
              <p className="text-xs text-white/20 py-5">
                Ainda não existem estudos publicados.
              </p>
            )}

          </div>
        )}
      </div>

    </div>
  );
}