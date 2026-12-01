import { jsPDF } from "jspdf";
import type { TeamMember } from "../firebase";

export const DEFAULT_REMOTE_LOCATION = "Remoto, via Teams, no link das aulas da turma";

export interface ReceiptPdfData {
  protocol: string;
  turmaCode?: string;
  turmaShortName?: string;
  turmaName?: string;
  displayDate?: string;
  slotTime: string;
  location?: string;
  projectTitle?: string;
  membersList?: TeamMember[];
  membersText?: string;
  cancelPassword?: string;
  presentationLink?: string;
  presentationFileName?: string;
}

export interface GeneratedPdfAsset {
  blob: Blob;
  blobUrl: string;
  filename: string;
}

/**
 * Normalizes text so jsPDF's built-in Helvetica (WinAnsiEncoding) renders cleanly
 * without garbled glyphs or crashes on emojis/special punctuation.
 */
function cleanPdfText(value: unknown, fallback = ""): string {
  if (value === null || value === undefined) return fallback;
  const raw = String(value)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "-")
    .replace(/\u00A0/g, " ")
    // Keep standard printable ASCII + Latin-1 accents (0x20-0x7E, 0xA0-0xFF) and newlines
    .replace(/[^\x20-\x7E\xA0-\xFF\n]/g, "")
    .trim();

  return raw || fallback;
}

export function buildSafeReceiptFilename(protocol: string): string {
  const safeProtocol = cleanPdfText(protocol, "UniCarioca")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 60);
  return `Comprovante_${safeProtocol || "Agendamento"}.pdf`;
}

export function createReceiptPdfBlob(data: ReceiptPdfData): { blob: Blob; filename: string } {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: [105, 148]
  });

  const protocol = cleanPdfText(data.protocol, "UNI-2026");
  const filename = buildSafeReceiptFilename(protocol);

  // UniCarioca Navy Header (#0A1733)
  doc.setFillColor(10, 23, 51);
  doc.rect(0, 0, 105, 30, "F");

  // Red Stripe Accent (#D0201A)
  doc.setFillColor(208, 32, 26);
  doc.rect(0, 0, 105, 3.5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text("UniCarioca - 2026/2", 10, 14);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(203, 212, 232);
  doc.text("Comprovante Oficial de Agendamento", 10, 20);
  doc.text(`Protocolo: ${protocol}`, 10, 25);

  // Section header
  doc.setTextColor(10, 23, 51);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("DADOS DA BANCADA:", 10, 37);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(52, 65, 94);

  let yOffset = 42.5;

  const turmaLabel = [
    cleanPdfText(data.turmaCode, ""),
    cleanPdfText(data.turmaShortName || data.turmaName, "")
  ]
    .filter(Boolean)
    .join(" - ") || "Turma Cadastrada";

  const splitTurma: string[] = doc.splitTextToSize(`Turma: ${turmaLabel}`, 85).slice(0, 2);
  doc.text(splitTurma, 10, yOffset);
  yOffset += splitTurma.length * 4 + 0.5;

  const dateText = cleanPdfText(data.displayDate, "Dezembro/2026");
  const splitDate: string[] = doc.splitTextToSize(`Data: ${dateText}`, 85).slice(0, 2);
  doc.text(splitDate, 10, yOffset);
  yOffset += splitDate.length * 4 + 0.5;

  const slotText = cleanPdfText(data.slotTime, "-");
  doc.text(`Horario: ${slotText}`, 10, yOffset);
  yOffset += 4.5;

  const locationText = cleanPdfText(data.location, DEFAULT_REMOTE_LOCATION);
  const splitLocal: string[] = doc.splitTextToSize(`Local: ${locationText}`, 85).slice(0, 2);
  doc.text(splitLocal, 10, yOffset);
  yOffset += splitLocal.length * 4 + 1;

  // Divider
  doc.setDrawColor(223, 228, 238);
  doc.line(10, yOffset, 95, yOffset);

  // Project Title
  yOffset += 5;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(10, 23, 51);
  doc.text("Tema / Projeto:", 10, yOffset);

  yOffset += 4;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(52, 65, 94);
  const projectText = cleanPdfText(data.projectTitle, "Projeto nao informado");
  const splitTitle: string[] = doc.splitTextToSize(projectText, 85).slice(0, 3);
  doc.text(splitTitle, 10, yOffset);
  yOffset += splitTitle.length * 3.8 + 2.5;

  // Members List
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(10, 23, 51);
  doc.text("Equipe (Nome e Matricula):", 10, yOffset);

  yOffset += 4;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(52, 65, 94);

  const hasPassword = Boolean(cleanPdfText(data.cancelPassword));
  const hasMaterial = Boolean(cleanPdfText(data.presentationLink || data.presentationFileName));
  // Reserve vertical space for password box, optional material, and footer
  const membersMaxY = 135 - (hasPassword ? 17 : 0) - (hasMaterial ? 10 : 0);

  const validMembers = (data.membersList || []).filter((m) => m && cleanPdfText(m.name));
  if (validMembers.length > 0) {
    let shownCount = 0;
    for (let idx = 0; idx < validMembers.length; idx++) {
      if (yOffset <= membersMaxY) {
        const m = validMembers[idx];
        const line = cleanPdfText(
          `${idx + 1}. ${cleanPdfText(m.name)} - Matr: ${cleanPdfText(m.matricula, "-")}`
        );
        const clippedLine = doc.splitTextToSize(line, 85)[0] || line;
        doc.text(clippedLine, 10, yOffset);
        yOffset += 3.5;
        shownCount++;
      }
    }
    const remaining = validMembers.length - shownCount;
    if (remaining > 0) {
      doc.setTextColor(102, 114, 140);
      doc.text(`+ ${remaining} integrante(s) cadastrado(s)`, 10, yOffset);
      yOffset += 3.5;
    }
  } else {
    const membersFallback = cleanPdfText(data.membersText, "Integrantes nao informados");
    const splitMembers: string[] = doc.splitTextToSize(membersFallback, 85);
    const maxLines = Math.max(1, Math.floor((membersMaxY - yOffset) / 3.5) + 1);
    const linesToDraw = splitMembers.slice(0, maxLines);
    doc.text(linesToDraw, 10, yOffset);
    yOffset += linesToDraw.length * 3.5;
  }

  // Cancellation Password Box
  const passwordText = cleanPdfText(data.cancelPassword);
  if (passwordText) {
    yOffset = Math.min(yOffset + 2, 114);
    doc.setFillColor(254, 242, 242);
    doc.roundedRect(10, yOffset, 85, 13, 2, 2, "F");
    doc.setDrawColor(208, 32, 26);
    doc.roundedRect(10, yOffset, 85, 13, 2, 2, "D");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(163, 20, 15);
    doc.text("CHAVE / SENHA DE CANCELAMENTO:", 13, yOffset + 4.5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(208, 32, 26);
    doc.text(passwordText, 13, yOffset + 10);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(6);
    doc.setTextColor(102, 114, 140);
    doc.text("(Necessaria caso precise cancelar)", 50, yOffset + 10);

    yOffset += 15.5;
  }

  // Presentation Link or File
  const presLink = cleanPdfText(data.presentationLink);
  const presFile = cleanPdfText(data.presentationFileName);
  if ((presLink || presFile) && yOffset < 133) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(208, 32, 26);
    doc.text("Material da Apresentacao:", 10, yOffset);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(102, 114, 140);
    const presText = presLink || `Arquivo anexo: ${presFile}`;
    const presLines: string[] = doc.splitTextToSize(presText, 85).slice(0, 2);
    doc.text(presLines, 10, yOffset + 3.2);
  }

  // Footer notice
  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(163, 20, 15);
  doc.text("Conecte-se com 15 minutos de antecedencia ao seu horario.", 10, 139);
  doc.setTextColor(102, 114, 140);
  doc.setFontSize(6);
  doc.text("Criado por Anderson Vieira (@anderson.vieira.contabil)", 10, 143);

  const arrayBuffer = doc.output("arraybuffer");
  const blob = new Blob([arrayBuffer], { type: "application/pdf" });

  return { blob, filename };
}

export function createReceiptPdfAsset(data: ReceiptPdfData): GeneratedPdfAsset {
  const { blob, filename } = createReceiptPdfBlob(data);
  const blobUrl = URL.createObjectURL(blob);
  return { blob, blobUrl, filename };
}

/**
 * Triggers a synchronous DOM-attached anchor download preserving user activation
 * across Chrome, Edge, Firefox, Safari, Android, and iframe contexts.
 */
export function triggerSyncPdfDownload(blobUrl: string, filename: string): void {
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  link.rel = "noopener noreferrer";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
