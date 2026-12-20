import { describe, expect, it } from "vitest";
import { categoriePourEcheance, cheminDocument, formaterTaille, libelleCategorie, typeFichier, validerTitre, verifierFichier } from "./documents";

const U = "00000000-0000-4000-8000-00000000000a";
const V = "11111111-1111-4111-8111-111111111111";
const F = "22222222-2222-4222-8222-222222222222";

describe("documents", () => {
  it("chemin construit uniquement à partir d'identifiants", () => {
    expect(cheminDocument(U, V, F, "application/pdf")).toBe(`${U}/${V}/${F}.pdf`);
    expect(cheminDocument(U, V, F, "image/heif")).toBe(`${U}/${V}/${F}.heic`);
    expect(cheminDocument(U, V, "../piege", "application/pdf")).toBeNull();
    expect(cheminDocument(U, V, F, "text/html")).toBeNull();
  });

  it("vérifie le type et la taille (50 Mo)", () => {
    expect(verifierFichier({ type: "application/pdf", size: 1000, name: "a.pdf" })).toBeNull();
    expect(verifierFichier({ type: "", size: 1000, name: "CARTE.JPEG" })).toBeNull(); // type absent : extension
    expect(verifierFichier({ type: "application/zip", size: 1000, name: "a.zip" })).toMatch(/PDF ou une photo/);
    expect(verifierFichier({ type: "application/pdf", size: 60 * 1024 * 1024, name: "a.pdf" })).toBe("Ce fichier pèse 60 Mo : 50 Mo maximum.");
    expect(verifierFichier({ type: "application/pdf", size: 0, name: "a.pdf" })).toBe("Ce fichier est vide.");
    expect(typeFichier({ type: "", name: "scan.heic" })).toBe("image/heic");
  });

  it("tailles lisibles, libellés et titre", () => {
    expect(formaterTaille(250 * 1024)).toBe("250 Ko");
    expect(formaterTaille(2.5 * 1024 * 1024)).toBe("2,5 Mo");
    expect(libelleCategorie("recu_taxe")).toBe("Reçus de taxes");
    expect(validerTitre("  Carte   grise ")).toBe("Carte grise");
    expect(validerTitre("   ")).toBeNull();
  });
});

describe("adresse d'envoi avec reprise", async () => {
  const { adresseTus } = await import("./televersement-document");
  it("utilise l'adresse de stockage directe de Supabase", () => {
    expect(adresseTus("https://pdhiizviinubxwxbjjnt.supabase.co")).toBe("https://pdhiizviinubxwxbjjnt.storage.supabase.co/storage/v1/upload/resumable");
    expect(adresseTus("http://localhost:54321")).toBe("http://localhost:54321/storage/v1/upload/resumable");
  });
});

describe("catégorie proposée pour une échéance", () => {
  it("assurance, TVM, visite, vidange, autre", () => {
    expect(["assurance", "tvm", "visite_technique", "vidange", "autre"].map(categoriePourEcheance)).toEqual(["assurance", "recu_taxe", "visite_technique", "facture_entretien", "autre"]);
  });
});
