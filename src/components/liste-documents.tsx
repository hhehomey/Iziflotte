import { BoutonAction } from "@/components/bouton-action";
import { supprimerDocument } from "@/app/(app)/documents/actions";
import { formaterDate } from "@/lib/dates";
import { formaterTaille } from "@/lib/documents";

export type DocumentLigne = { id: string; titre: string; categorie: string; type_mime: string; taille: number; date_document: string | null; cree_le: string };

function Icone({ pdf }: { pdf: boolean }) {
  return (
    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-xs font-extrabold ${pdf ? "bg-red-50 text-red-700" : "bg-sky-50 text-sky-700"}`} aria-hidden="true">
      {pdf ? "PDF" : "PHOTO"}
    </span>
  );
}

// Liste de documents ; chaque ligne ouvre un lien temporaire créé au clic.
export function ListeDocuments({ documents, suppression = false }: { documents: DocumentLigne[]; suppression?: boolean }) {
  return (
    <ul className="divide-y divide-bordure">
      {documents.map((d) => (
        <li key={d.id} className="py-3">
          <div className="flex items-center gap-3">
            <Icone pdf={d.type_mime === "application/pdf"} />
            <a href={`/documents/${d.id}/ouvrir`} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1">
              <span className="block truncate font-semibold hover:underline">{d.titre}</span>
              <span className="block text-sm text-gris">
                {d.date_document ? formaterDate(d.date_document) : `Ajouté le ${formaterDate(d.cree_le.slice(0, 10))}`} · {formaterTaille(d.taille)}
              </span>
            </a>
            <a href={`/documents/${d.id}/ouvrir`} target="_blank" rel="noopener noreferrer" className="bouton-secondaire min-h-[44px] shrink-0 px-4 text-sm">
              Ouvrir
            </a>
          </div>
          {suppression && (
            <details className="ml-14 mt-2 text-sm">
              <summary className="cursor-pointer text-gris">Supprimer</summary>
              <div className="mt-2 max-w-sm">
                <BoutonAction action={supprimerDocument.bind(null, d.id)} libelle="Supprimer le document" enCoursLibelle="Suppression…" confirmation="Je confirme : le fichier sera supprimé définitivement." danger />
              </div>
            </details>
          )}
        </li>
      ))}
    </ul>
  );
}
