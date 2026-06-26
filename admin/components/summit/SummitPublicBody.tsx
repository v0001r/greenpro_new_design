"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { FaFacebookF, FaInstagram, FaLinkedinIn, FaXTwitter } from "react-icons/fa6";
import { publicPath } from "@/lib/publicPath";
import { cn } from "@/lib/cn";
import { normalizeSpeakerKeyPoint, type SummitData } from "@/lib/summit.types";
import {
  hasBulletItemText,
  isBannerFilled,
  isPdfFilled,
  isRichTextSectionFilled,
  isSpeakerFilled,
  isSponsorFilled,
} from "@/lib/summitSectionVisibility";
import {
  SUMMIT_WHO_CAN_REGISTER,
  parseAgendaTabs,
  summitPdfPublicLabel,
} from "@/components/summit/summitPublicUtils";

type SummitPublicBodyProps = {
  data: SummitData;
};

const SITE_NAV = [
  { label: "Home" },
  { label: "About Us" },
  { label: "Sustainability", hasDropdown: true },
  { label: "Industrial Products", hasDropdown: true },
  { label: "Membership", hasDropdown: true },
  { label: "Testimonials" },
  { label: "Gallery" },
] as const;

export function SummitPublicBody({ data: e }: SummitPublicBodyProps) {
  const banners = e.banners.filter(isBannerFilled);
  const industrialPdfs = e.industrialPdfs.filter(isPdfFilled);
  const buildingsPdfs = e.buildingsPdfs.filter(isPdfFilled);
  const downloadPills = useMemo(() => {
    const pills: { id: string; label: string; url: string }[] = [];
    for (const pdf of industrialPdfs) {
      pills.push({ id: pdf.id, label: summitPdfPublicLabel(pdf, "industrial"), url: pdf.fileUrl });
    }
    for (const pdf of buildingsPdfs) {
      pills.push({ id: pdf.id, label: summitPdfPublicLabel(pdf, "buildings"), url: pdf.fileUrl });
    }
    return pills;
  }, [industrialPdfs, buildingsPdfs]);
  const speakers = e.speakers.filter(isSpeakerFilled);
  const sponsors = e.sponsors.filter(isSponsorFilled);
  const agendaTabs = useMemo(() => {
    const parsed = parseAgendaTabs(e.agenda.content);
    if (parsed.length > 0) return parsed;
    if (!isRichTextSectionFilled(e.agenda)) return [];
    return [{ label: e.agenda.title || "Agenda", html: e.agenda.content }];
  }, [e.agenda.content, e.agenda.title]);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [agendaTab, setAgendaTab] = useState(0);

  const highlightItems = e.highlights.map((h) => h.text).filter((text) => text.trim());
  const outcomeItems = e.eventOutcomes.map((h) => h.text).filter((text) => text.trim());
  const focusItems = e.areaPoints.map((h) => h.text).filter((text) => text.trim());

  const activeBanner = banners[bannerIndex] ?? banners[0];
  const summitYear = e.basic.year || new Date().getFullYear().toString();

  return (
    <div className="w-full bg-white text-[#333]">
      <SummitSiteHeader />

      {banners.length > 0 && activeBanner ? (
        <section className="bg-white">
          <div className="mx-auto max-w-[1200px] px-4 pt-4">
            {activeBanner.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeBanner.imageUrl}
                alt=""
                className="block aspect-[1170/490] w-full rounded-sm object-cover"
              />
            ) : (
              <div className="flex aspect-[1170/490] w-full items-center justify-center rounded-sm bg-gray-100 text-gray-500">
                Banner
              </div>
            )}
          </div>
          {banners.length > 1 ? (
            <div className="mx-auto flex max-w-[1200px] items-center justify-between px-4 py-3">
              <div className="flex gap-1.5">
                {banners.map((b, i) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBannerIndex(i)}
                    className={cn(
                      "h-2.5 w-2.5 rounded-full transition-colors",
                      i === bannerIndex ? "bg-[#3d6b4f]" : "bg-gray-300"
                    )}
                    aria-label={`Banner ${i + 1}`}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setBannerIndex((i) => (i - 1 + banners.length) % banners.length)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-[#3d6b4f] shadow-sm"
                  aria-label="Previous banner"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setBannerIndex((i) => (i + 1) % banners.length)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-[#3d6b4f] shadow-sm"
                  aria-label="Next banner"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {downloadPills.length > 0 ? (
        <section className="border-b border-gray-100 bg-white px-4 py-6">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-center gap-4">
            {downloadPills.map((pill) => (
              <PdfPill key={pill.id} label={pill.label} downloadName={pill.label} url={pill.url} />
            ))}
          </div>
        </section>
      ) : null}

      {isRichTextSectionFilled(e.aboutGreenPro) ? (
        <ContentSection title={e.aboutGreenPro.title}>
          <RichHtml html={e.aboutGreenPro.content} />
        </ContentSection>
      ) : null}

      {isRichTextSectionFilled(e.aboutSummit) ? (
        <ContentSection title={e.aboutSummit.title}>
          <RichHtml html={e.aboutSummit.content} />
        </ContentSection>
      ) : null}

      {hasBulletItemText(e.highlights) ? (
        <ContentSection title={e.highlightsTitle}>
          <BulletList items={highlightItems} />
        </ContentSection>
      ) : null}

      {hasBulletItemText(e.areaPoints) ? (
        <ContentSection title={e.focusedAreaTitle}>
          <BulletList items={focusItems} />
        </ContentSection>
      ) : null}

      {hasBulletItemText(e.eventOutcomes) ? (
        <ContentSection title={e.eventOutcomesTitle}>
          <BulletList items={outcomeItems} />
        </ContentSection>
      ) : null}

      {speakers.length > 0 ? (
        <section className="border-b border-gray-100 bg-white px-4 py-10">
          <div className="mx-auto max-w-[1200px]">
            <SectionHeading title="Speaker Highlights" />
            <p className="mb-8 text-center text-sm text-gray-600">
              Meet the experts shaping sustainable building and industrial practices.
            </p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {speakers.map((s) => {
                const keyPointText = normalizeSpeakerKeyPoint(s.keyPoint);
                return (
                  <article
                    key={s.id}
                    className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm"
                  >
                    {s.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.imageUrl} alt={s.name} className="h-48 w-full object-cover" />
                    ) : (
                      <div className="flex h-48 items-center justify-center bg-gray-100 text-xs text-gray-500">
                        No photo
                      </div>
                    )}
                    <div className="space-y-2 p-4 text-center">
                      <h3 className="text-sm font-bold leading-snug text-[#3d6b4f]">{s.name || "Speaker"}</h3>
                      {s.sub ? <p className="text-xs font-medium text-gray-800">{s.sub}</p> : null}
                      {keyPointText ? (
                        <p className="text-xs leading-relaxed text-gray-600">{keyPointText}</p>
                      ) : null}
                      {(s.tags ?? []).length > 0 ? (
                        <div className="flex flex-wrap justify-center gap-1 pt-1">
                          {(s.tags ?? []).map((t) => (
                            <span
                              key={t}
                              className="rounded bg-[#3d6b4f]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#3d6b4f]"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {isRichTextSectionFilled(e.agenda) ? (
        <section className="border-b border-gray-100 bg-white px-4 py-10">
          <div className="mx-auto max-w-[1200px]">
            <SectionHeading title={e.agenda.title} />
            {agendaTabs.length > 1 ? (
              <div className="mb-6 flex flex-wrap justify-center gap-2 border-b border-gray-200 pb-1">
                {agendaTabs.map((tab, i) => (
                  <button
                    key={tab.label}
                    type="button"
                    onClick={() => setAgendaTab(i)}
                    className={cn(
                      "rounded-t-md px-4 py-2 text-sm font-medium transition-colors",
                      agendaTab === i
                        ? "border-b-2 border-[#3d6b4f] bg-white text-[#3d6b4f]"
                        : "text-gray-600 hover:text-[#3d6b4f]"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            ) : null}
            <RichHtml html={agendaTabs[agendaTab]?.html ?? e.agenda.content} align="left" />
          </div>
        </section>
      ) : null}

      {sponsors.length > 0 ? (
        <section className="border-b border-gray-100 bg-white px-4 py-10">
          <div className="mx-auto max-w-[1200px]">
            <SectionHeading title={e.sponsorsTitle} />
            <p className="mb-8 text-center text-sm text-gray-600">
              We wouldn&apos;t be able to host our conference without help from these amazing companies.
            </p>
            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-4">
              {sponsors.map((s) => (
                <div key={s.id} className="flex flex-col items-center text-center">
                  <div className="flex h-28 w-full max-w-[180px] items-center justify-center rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                    {s.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.logoUrl} alt={s.name || s.tier} className="max-h-20 max-w-full object-contain" />
                    ) : (
                      <span className="text-xs text-gray-500">{s.name || "Logo"}</span>
                    )}
                  </div>
                  <p className="mt-3 text-sm font-medium text-gray-800">{s.tier || "Partner"}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <WhoCanRegisterSection />

      <SummitSiteFooter year={summitYear} />
    </div>
  );
}

function SummitSiteHeader() {
  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-6 px-4 py-3 lg:gap-10">
        <Image
          src={publicPath("/logo.png")}
          alt="GreenPro"
          width={52}
          height={52}
          className="h-[52px] w-[52px] shrink-0 object-contain"
          priority
        />
        <nav className="flex flex-1 flex-wrap items-center justify-center gap-x-5 gap-y-2 lg:gap-x-7">
          {SITE_NAV.map((item) => (
            <span
              key={item.label}
              className="inline-flex cursor-default items-center gap-0.5 text-[14px] text-[#333] hover:text-[#3d6b4f]"
            >
              {item.label}
              {"hasDropdown" in item && item.hasDropdown ? (
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#333]" aria-hidden />
              ) : null}
            </span>
          ))}
        </nav>
      </div>
    </header>
  );
}

function SummitSiteFooter({ year }: { year: string }) {
  return (
    <footer className="border-t border-gray-200 bg-[#f8f8f8]">
      <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Image
            src={publicPath("/logo.png")}
            alt="GreenPro"
            width={48}
            height={48}
            className="mb-4 h-12 w-12 object-contain"
          />
          <p className="max-w-sm text-sm leading-relaxed text-gray-600">
            GreenPro drives sustainable product certification and industry collaboration for a greener built
            environment.
          </p>
          <div className="mt-4 flex gap-2">
            <FooterSocialIcon icon={<FaFacebookF className="h-4 w-4" />} label="Facebook" />
            <FooterSocialIcon icon={<FaXTwitter className="h-4 w-4" />} label="X" />
            <FooterSocialIcon icon={<FaLinkedinIn className="h-4 w-4" />} label="LinkedIn" />
            <FooterSocialIcon icon={<FaInstagram className="h-4 w-4" />} label="Instagram" />
          </div>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-800">Company</p>
          <ul className="space-y-2 text-sm text-gray-600">
            {["Home", "About Us"].map((link) => (
              <li key={link}>{link}</li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-800">Resources</p>
          <ul className="space-y-2 text-sm text-gray-600">
            {["Industrial Products", "Membership", "Contact"].map((link) => (
              <li key={link}>{link}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t border-gray-200 px-4 py-4">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
          <span>© GreenPro {year}. All rights reserved.</span>
          <span className="text-[#1976d2]">Powered by GreenPro</span>
        </div>
      </div>
    </footer>
  );
}

function FooterSocialIcon({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span
      className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600"
      aria-label={label}
    >
      {icon}
    </span>
  );
}

function WhoCanRegisterSection() {
  const { title, subtitle, columns } = SUMMIT_WHO_CAN_REGISTER;
  return (
    <section className="border-b border-gray-100 bg-white px-4 py-10">
      <div className="mx-auto max-w-[1200px]">
        <SectionHeading title={title} />
        <p className="mb-8 text-center text-sm text-gray-600">{subtitle}</p>
        <div className="grid gap-4 md:grid-cols-3">
          {columns.map((column) => (
            <div key={column.title} className="rounded-lg bg-[#f3f3f3] px-6 py-5">
              <p className="mb-4 text-center text-sm font-bold text-[#3d6b4f]">{column.title}</p>
              <ul className="space-y-2.5 text-sm text-gray-700">
                {column.items.map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#3d6b4f]" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function SectionHeading({ title }: { title: string }) {
  return (
    <h2 className="mb-6 text-center text-2xl font-bold text-[#3d6b4f] sm:text-[1.65rem]">{title}</h2>
  );
}

function ContentSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-gray-100 bg-white px-4 py-10">
      <div className="mx-auto max-w-[1200px]">
        <SectionHeading title={title} />
        {children}
      </div>
    </section>
  );
}

function RichHtml({ html, align = "center" }: { html: string; align?: "center" | "left" }) {
  return (
    <div
      className={cn(
        "prose prose-sm max-w-none text-gray-700 prose-p:leading-relaxed [&_a]:text-[#3d6b4f] [&_a]:underline",
        align === "center"
          ? "mx-auto max-w-[980px] text-center [&_p]:text-justify"
          : "text-left [&_li]:text-left [&_ul]:list-disc [&_ul]:pl-5"
      )}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="mx-auto max-w-[980px] list-disc space-y-2 pl-6 text-left text-sm leading-relaxed text-gray-700">
      {items.map((text, i) => (
        <li key={`${i}-${text.slice(0, 24)}`}>{text}</li>
      ))}
    </ul>
  );
}

function pdfDownloadFileName(name: string): string {
  const base = name.trim() || "document";
  return base.toLowerCase().endsWith(".pdf") ? base : `${base}.pdf`;
}

function PdfPill({
  label,
  downloadName,
  url,
}: {
  label: string;
  downloadName: string;
  url?: string;
}) {
  const className =
    "inline-flex min-w-[200px] items-center justify-center rounded-full bg-[#3d6b4f] px-10 py-3 text-center text-base font-semibold text-white shadow-md transition-colors hover:bg-[#2d5a45] sm:min-w-[280px]";
  if (url) {
    return (
      <a href={url} download={pdfDownloadFileName(downloadName)} className={className}>
        {label}
      </a>
    );
  }
  return <span className={className}>{label}</span>;
}
