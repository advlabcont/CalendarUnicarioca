import React, { useState, useEffect } from "react";
import { 
  X, 
  Calendar, 
  Users, 
  Download, 
  Copy, 
  Check, 
  Award,
  ExternalLink,
  Presentation,
  FileCheck,
  Key,
  Trash2,
  AlertTriangle,
  MapPin,
  Printer,
  Eye
} from "lucide-react";
import { Booking, EventConfig } from "../firebase";
import {
  createReceiptPdfAsset,
  triggerSyncPdfDownload,
  DEFAULT_REMOTE_LOCATION,
  type GeneratedPdfAsset
} from "../utils/receiptPdf";

interface StudentTicketModalProps {
  booking: Booking;
  eventConfig?: EventConfig;
  onClose: () => void;
  onCancelBooking?: (booking: Booking) => void;
}

export default function StudentTicketModal({ booking, onClose, onCancelBooking }: StudentTicketModalProps) {
  const [copied, setCopied] = useState(false);
  const [copiedPwd, setCopiedPwd] = useState(false);
  const [pdfAsset, setPdfAsset] = useState<GeneratedPdfAsset | null>(null);
  const [pdfStatus, setPdfStatus] = useState<"idle" | "downloaded" | "error">("idle");
  const [pdfError, setPdfError] = useState("");
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  const cleanId = (booking.id || "0000").replace(/[^a-zA-Z0-9]/g, "");
  const createdSuffix = String(booking.createdAt || Date.now()).slice(-4);
  const protocol = booking.protocol || `UNI-${booking.turmaCode || "2026"}-${cleanId.slice(-4)}-${createdSuffix}`;

  const handleCopy = () => {
    const text = `COMPROVANTE OFICIAL • UniCarioca 2026/2\nProtocolo: ${protocol}\nTurma: ${booking.turmaCode || ""} - ${booking.turmaName || ""}\nData: ${booking.presentationDate || ""}\nHorário: ${booking.slot}\nLocal: ${DEFAULT_REMOTE_LOCATION}\nProjeto: ${booking.projectTitle}\nIntegrantes:\n${booking.members}${booking.cancelPassword ? `\nSenha de Cancelamento: ${booking.cancelPassword}` : ""}${booking.presentationLink ? `\nApresentação: ${booking.presentationLink}` : ""}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const buildPdfData = () => ({
    protocol,
    turmaCode: booking.turmaCode || "Cadastrada",
    turmaName: booking.turmaName || "",
    displayDate: booking.presentationDate || "Dezembro/2026",
    slotTime: booking.slot || "-",
    location: DEFAULT_REMOTE_LOCATION,
    projectTitle: booking.projectTitle || "",
    membersList: booking.membersList,
    membersText: booking.members || "",
    cancelPassword: booking.cancelPassword || "",
    presentationLink: booking.presentationLink || "",
    presentationFileName: booking.presentationFileName || ""
  });

  useEffect(() => {
    let createdAsset: GeneratedPdfAsset | null = null;
    try {
      createdAsset = createReceiptPdfAsset(buildPdfData());
      setPdfAsset(createdAsset);
      setPdfError("");
    } catch (err) {
      console.error("Erro ao preparar PDF do comprovante:", err);
      setPdfAsset(null);
      setPdfError("Não foi possível preparar o arquivo PDF automaticamente. Use a opção Imprimir / Salvar PDF abaixo.");
    }

    return () => {
      if (createdAsset?.blobUrl) {
        URL.revokeObjectURL(createdAsset.blobUrl);
      }
    };
  }, [booking, protocol]);

  const handleDownloadTicketClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    try {
      setPdfError("");
      if (!pdfAsset) {
        e.preventDefault();
        const asset = createReceiptPdfAsset(buildPdfData());
        setPdfAsset(asset);
        triggerSyncPdfDownload(asset.blobUrl, asset.filename);
      }
      setPdfStatus("downloaded");
      setTimeout(() => setPdfStatus("idle"), 5000);
    } catch (err) {
      e.preventDefault();
      console.error("Erro ao baixar PDF do comprovante:", err);
      setPdfStatus("error");
      setPdfError("Não foi possível iniciar o download do PDF. Utilize a opção Imprimir / Salvar PDF abaixo.");
    }
  };

  return (
    <div className="fixed inset-0 bg-[#0A1733]/70 backdrop-blur-sm flex items-start sm:items-center justify-center p-4 z-50 overflow-y-auto font-sans animate-fade-in">
      <div className="bg-white rounded-2xl border border-[#DFE4EE] shadow-2xl max-w-md w-full overflow-hidden relative my-auto receipt-printable">
        
        {/* Ticket Top Ribbon */}
        <div className="bg-[#0A1733] text-white p-6 relative border-b-2 border-[#D0201A]">
          <button
            onClick={onClose}
            className="absolute right-4 top-4 text-[#CBD4E8] hover:text-white bg-white/10 hover:bg-white/20 p-1.5 rounded-full transition"
            aria-label="Fechar"
            id="close-ticket-btn"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-[#D0201A] text-white text-[10px] font-bold uppercase tracking-wider">
              {booking.turmaCode || "UniCarioca"}
            </span>
            <span className="text-[11px] text-[#CBD4E8] font-medium">
              Comprovante Oficial de Inscrição
            </span>
          </div>

          <h3 className="font-extrabold text-xl tracking-tight text-white">
            Vaga Confirmada
          </h3>
          <p className="text-[#CBD4E8] text-xs font-mono mt-1">
            Protocolo: {protocol}
          </p>
        </div>

        {/* Ticket Details */}
        <div className="p-6 space-y-4">
          {/* Main Card */}
          <div className="bg-[#F3F5FA] border border-[#DFE4EE] rounded-xl p-4 space-y-3 relative">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-bold text-[#D0201A] uppercase tracking-wider block">
                  Projeto / Tema
                </span>
                <h4 className="font-bold text-[#0A1733] text-sm leading-snug mt-0.5">
                  {booking.projectTitle}
                </h4>
              </div>
              <span className="font-mono text-xs font-bold text-[#D0201A] bg-[#FDECEA] border border-[#D0201A]/30 px-2.5 py-1 rounded-full flex-shrink-0">
                {booking.slot}
              </span>
            </div>

            <div className="border-t border-[#DFE4EE] pt-2.5 space-y-2 text-xs text-[#34415E]">
              {booking.turmaName && (
                <p className="text-[11px] text-[#66728C] leading-snug">
                  <strong>Disciplina:</strong> {booking.turmaName}
                </p>
              )}
              {booking.presentationDate && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[#D0201A]" />
                  <span><strong>Data:</strong> {booking.presentationDate}</span>
                </div>
              )}

              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#D0201A] flex-shrink-0 mt-0.5" />
                <span><strong>Local:</strong> Remoto, via Teams, no link das aulas da turma</span>
              </div>

              {/* Members List with Matrícula */}
              <div className="space-y-1">
                <span className="font-bold text-[#0A1733] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#66728C]" />
                  Integrantes da Equipe:
                </span>
                {booking.membersList && booking.membersList.length > 0 ? (
                  <ul className="pl-5 space-y-0.5 text-[11px] text-[#66728C] list-disc">
                    {booking.membersList.map((m, i) => (
                      <li key={i}>
                        <strong className="text-[#34415E]">{m.name}</strong> • Matrícula: {m.matricula}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] text-[#66728C] pl-2">{booking.members}</p>
                )}
              </div>

              {/* Presentation Link or Attachment */}
              {(booking.presentationLink || booking.presentationFileName) && (
                <div className="pt-2 border-t border-[#DFE4EE]">
                  <span className="font-bold text-[#0A1733] flex items-center gap-1.5 text-xs mb-1">
                    <Presentation className="w-3.5 h-3.5 text-[#D0201A]" />
                    Material da Apresentação:
                  </span>
                  {booking.presentationLink && (
                    <a
                      href={booking.presentationLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D0201A] hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Acessar Slides / Apresentação Online
                    </a>
                  )}
                  {booking.presentationFileName && (
                    <p className="text-[11px] text-[#66728C] flex items-center gap-1.5 mt-0.5">
                      <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Arquivo anexado: {booking.presentationFileName}
                    </p>
                  )}
                </div>
              )}
            </div>

            {booking.grade && (
              <div className="bg-[#FDECEA] border border-[#D0201A]/30 rounded-xl p-2.5 flex items-center justify-between text-xs mt-2">
                <span className="font-bold text-[#A3140F] flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-[#D0201A]" />
                  Nota da Apresentação
                </span>
                <span className="font-mono font-bold text-[#D0201A] text-sm">{booking.grade}</span>
              </div>
            )}
          </div>

          {/* Cancellation Password Highlight */}
          {booking.cancelPassword && (
            <div className="bg-[#FEF2F2] border border-[#D0201A]/30 rounded-xl p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-[#FDECEA] text-[#D0201A] rounded-lg">
                  <Key className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] text-[#66728C] font-semibold block uppercase">
                    Senha de Cancelamento
                  </span>
                  <span className="font-mono font-black text-sm text-[#D0201A] tracking-wider">
                    {booking.cancelPassword}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(booking.cancelPassword || "");
                  setCopiedPwd(true);
                  setTimeout(() => setCopiedPwd(false), 2000);
                }}
                className="text-xs font-bold text-[#D0201A] hover:underline flex items-center gap-1 cursor-pointer"
              >
                {copiedPwd ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedPwd ? "Copiada" : "Copiar"}
              </button>
            </div>
          )}

          {pdfStatus === "downloaded" && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-medium flex items-center justify-center gap-1.5 no-print">
              <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              <span>Download do PDF iniciado! Confira a pasta de Downloads.</span>
            </div>
          )}

          {pdfError && (
            <div className="p-2.5 rounded-xl bg-[#FDECEA] border border-[#D0201A]/30 text-[#A3140F] text-[11px] font-medium flex items-center gap-1.5 no-print">
              <AlertTriangle className="w-3.5 h-3.5 text-[#D0201A] flex-shrink-0" />
              <span>{pdfError}</span>
            </div>
          )}

          {showPdfPreview && pdfAsset && (
            <div className="rounded-xl overflow-hidden border border-[#DFE4EE] bg-[#F3F5FA] no-print">
              <iframe
                src={pdfAsset.blobUrl}
                title="Pré-visualização do Comprovante PDF"
                className="w-full h-64 bg-white"
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-2 no-print">
            <a
              href={pdfAsset?.blobUrl || "#"}
              download={pdfAsset?.filename || `Comprovante_${protocol}.pdf`}
              onClick={handleDownloadTicketClick}
              className="w-full btn-pill-red text-xs py-3 shadow-md cursor-pointer"
              id="download-ticket-pdf-btn"
            >
              <Download className="w-4 h-4" />
              Baixar Comprovante em PDF
            </a>

            <div className="grid grid-cols-2 gap-2">
              {pdfAsset && (
                <button
                  type="button"
                  onClick={() => setShowPdfPreview((prev) => !prev)}
                  className="btn-pill-outline text-[11px] py-2 px-3 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-[#0A1733]" />
                  <span>{showPdfPreview ? "Ocultar PDF" : "Visualizar PDF"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => window.print()}
                className={`btn-pill-outline text-[11px] py-2 px-3 cursor-pointer ${!pdfAsset ? "col-span-2" : ""}`}
              >
                <Printer className="w-3.5 h-3.5 text-[#D0201A]" />
                <span>Imprimir / Salvar PDF</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="w-full btn-pill-outline text-xs py-2.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-[#D0201A]" /> : <Copy className="w-4 h-4 text-[#66728C]" />}
              {copied ? "Dados Copiados!" : "Copiar Dados da Inscrição"}
            </button>

            {onCancelBooking && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCancelBooking(booking);
                }}
                className="w-full py-2.5 px-3 rounded-xl border border-red-200 text-[#D0201A] hover:bg-[#FDECEA] text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Cancelar Este Agendamento</span>
              </button>
            )}
          </div>

          <div className="space-y-1 text-center">
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Guarde o número de protocolo e sua senha para gerenciar ou confirmar seu horário no dia da apresentação.
            </p>
            <p className="text-[10px] text-[#66728C] pt-1">
              Criado por <strong>Anderson Vieira</strong> •{" "}
              <a
                href="https://instagram.com/anderson.vieira.contabil"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#D0201A] hover:underline font-bold"
              >
                @anderson.vieira.contabil
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
