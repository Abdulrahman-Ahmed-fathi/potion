
"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale } from "next-intl";
import { getAdminTranslator } from "@/lib/admin-i18n";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { motion } from "framer-motion";
import {
  Mail,
  Phone,
  MapPin,
  MessageCircle,
  Sparkles,
  Send,
  ShieldCheck,
} from "lucide-react";
import { DirectionalArrow } from "@/components/ui/DirectionalArrow";

import { SafeImage } from "@/components/store/SafeImage";
import { contactSchema } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

import { z } from "zod";
import dynamic from "next/dynamic";

import { STORE_MAP_ANCHOR } from "@/lib/store-map-url";
import type { StoreMapProps } from "@/components/store/StoreMap";

// ==================================================
// DYNAMIC COMPONENTS
// ==================================================

const AboutGallery = dynamic(
  () =>
    import("@/components/store/AboutGallery").then(
      (m) => m.AboutGallery
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-[400px] w-full animate-pulse rounded-[28px] bg-blush/50 sm:h-[550px]" />
    ),
  }
);

const StoreMap = dynamic<StoreMapProps>(
  () =>
    import("@/components/store/StoreMap").then(
      (m) => m.StoreMap
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-[400px] w-full animate-pulse rounded-[28px] bg-blush/50" />
    ),
  }
);

// ==================================================
// TYPES
// ==================================================

type ContactFormData = z.infer<typeof contactSchema>;

interface AboutContentProps {
  aboutText: string;
  storeName: string;
  heroImageUrl: string | null;
  galleryImages: string[];
  showGallerySection: boolean;
  instagramUrl: string;
  phone: string;
  email: string;
  address: string;
  facebookUrl: string;
  whatsapp: string;
  showMapSection: boolean;
  mapLocations: {
    id: string;
    name: string;
    address: string;
    lat: number;
    lng: number;
  }[];
}

// ==================================================
// COMPONENT
// ==================================================

export function AboutContent({
  aboutText,
  storeName,
  heroImageUrl,
  galleryImages,
  showGallerySection,
  instagramUrl,
  phone,
  email,
  address,
  facebookUrl,
  whatsapp,
  showMapSection,
  mapLocations,
}: AboutContentProps) {
  const locale = useLocale();
  const ar = locale === "ar";
  const t = getAdminTranslator(locale);
  const whatsappUrl = buildWhatsAppUrl(whatsapp);

  const searchParams = useSearchParams();
  const locationParam = searchParams.get("location");

  const mapSectionRef = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState(false);

  const paragraphs = aboutText ? aboutText.split("\n\n") : [];

  const hasGallery =
    showGallerySection && galleryImages.length > 0;

  // ==================================================
  // MAP DEEP LINK
  // ==================================================

  useEffect(() => {
    const shouldScroll =
      locationParam ||
      (typeof window !== "undefined" &&
        window.location.hash === `#${STORE_MAP_ANCHOR}`);

    if (!shouldScroll) return;

    const timer = setTimeout(() => {
      mapSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 600);

    return () => clearTimeout(timer);
  }, [locationParam]);

  // ==================================================
  // CONTACT FORM
  // ==================================================

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema) as never,
  });

  const onSubmit = async (data: ContactFormData) => {
    setLoading(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      const result = await res.json();

      if (!res.ok) {
        toast.error(result.error || t("admin.toasts.contactFailed"));
        return;
      }

      toast.success(t("admin.toasts.contactSent"));
      reset();
    } catch {
      toast.error(t("admin.toasts.contactFailed"));
    } finally {
      setLoading(false);
    }
  };

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <div className="overflow-hidden bg-canvas">

      {/* ================================================== */}
      {/* HERO / OUR STORY */}
      {/* ================================================== */}

      <section className="relative isolate overflow-hidden bg-canvas">

        {/* Background Decoration */}
        <div className="pointer-events-none absolute -start-40 top-20 h-[420px] w-[420px] rounded-full bg-blush/70 blur-[130px]" />

        <div className="pointer-events-none absolute -end-40 bottom-0 h-[450px] w-[450px] rounded-full bg-primary/[0.07] blur-[140px]" />

        {/* rtl-allow: decorative background glow */}
        <div className="pointer-events-none absolute end-[45%] top-20 hidden h-64 w-64 rounded-full border border-primary/[0.06] lg:block" />

        <div className="relative mx-auto grid max-w-container items-center gap-12 px-4 py-16 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 lg:py-28">

          {/* LEFT: STORY CONTENT */}
          <div className="relative z-10">

            {/* Eyebrow */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-7 inline-flex items-center gap-2.5 rounded-full border border-primary/15 bg-white/70 px-4 py-2.5 shadow-sm backdrop-blur-sm"
            >
              <Sparkles className="h-3.5 w-3.5 text-burgundy" />

              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-burgundy sm:text-[11px]">
                Discover {storeName}
              </span>
            </motion.div>

            {/* Main Heading */}
            {paragraphs.length > 0 ? (
              <>
                <motion.h1
                  initial={{ opacity: 0, y: 25 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.1 }}
                  className="max-w-2xl font-serif text-4xl font-semibold leading-[1.16] tracking-tight text-ink sm:text-5xl md:text-6xl lg:text-[4.25rem]"
                >
                  {paragraphs[0]}
                </motion.h1>

                {/* Decorative Accent */}
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.6, delay: 0.4 }}
                  className="mt-7 flex origin-start items-center gap-3"
                >
                  <span className="h-[2px] w-12 bg-burgundy" />

                  <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-primary">
                    {ar ? "قصتنا وفلسفتنا" : "Our Story & Philosophy"}
                  </span>
                </motion.div>

                {/* Remaining Paragraphs */}
                {paragraphs.length > 1 && (
                  <div className="mt-8 space-y-5">
                    {paragraphs.slice(1).map((para, index) => (
                      <motion.p
                        key={index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.5,
                          delay: 0.5 + index * 0.12,
                        }}
                        className="max-w-xl border-s-2 border-primary/20 ps-5 text-sm leading-8 text-muted sm:text-base sm:leading-9"
                      >
                        {para}
                      </motion.p>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <motion.h1
                  initial={{ opacity: 0, y: 25 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.1 }}
                  className="mt-2 font-serif text-5xl font-semibold leading-tight tracking-tight text-ink sm:text-6xl lg:text-7xl"
                >
                  {ar ? "قصتنا" : "Our Story"}
                </motion.h1>

                <p className="mt-7 max-w-xl text-sm leading-8 text-muted sm:text-base">
                  {ar ? "قصتنا قريبًا." : "Our story is coming soon."}
                </p>

                <div className="mt-7 h-[2px] w-12 bg-burgundy" />
              </>
            )}

            {/* Bottom Caption */}
            <div className="mt-10 flex items-center gap-3">
              <span className="h-px w-8 bg-primary/30" />

              <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-muted">
                The POTION Experience
              </span>
            </div>

          </div>

          {/* RIGHT: HERO IMAGE */}
          <motion.div
            initial={{ opacity: 0, x: 35 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.25, duration: 0.8 }}
            className="relative mx-auto w-full max-w-[550px] lg:ms-auto"
          >

            {/* Decorative Rings */}
            <div className="pointer-events-none absolute -end-5 -top-5 h-28 w-28 rounded-full border border-primary/20 sm:-end-7 sm:-top-7 sm:h-36 sm:w-36 lg:-end-8 lg:-top-8 lg:h-44 lg:w-44" />

            <div className="pointer-events-none absolute -bottom-8 -start-8 h-48 w-48 rounded-full bg-blush blur-3xl" />

            {/* Image Frame */}
            <div className="relative z-10 overflow-hidden rounded-[28px] border-[6px] border-white/80 bg-white p-2 shadow-[0_30px_80px_-25px_rgba(60,35,45,0.22)] sm:rounded-[36px] sm:border-[8px]">

              <div className="relative flex min-h-[340px] items-center justify-center overflow-hidden rounded-[21px] bg-blush/40 sm:min-h-[480px] sm:rounded-[27px]">

                {heroImageUrl ? (
                  <SafeImage
                    src={heroImageUrl}
                    alt={storeName}
                    width={700}
                    height={700}
                    className="mx-auto h-[340px] w-full object-contain transition-transform duration-700 hover:scale-[1.03] sm:h-[480px]"
                    priority
                    sizes="(max-width: 1024px) 100vw, 45vw"
                  />
                ) : (
                  <div className="flex h-[340px] w-full flex-col items-center justify-center gap-5 bg-gradient-to-br from-blush via-blush/70 to-primary/10 text-center sm:h-[480px]">

                    <div className="flex h-16 w-16 items-center justify-center rounded-full border border-primary/15 bg-white/60">
                      <Sparkles className="h-7 w-7 text-burgundy" />
                    </div>

                    <div>
                      <p className="font-serif text-4xl font-semibold text-ink">
                        {storeName}
                      </p>

                      <p className="mt-3 text-[9px] font-semibold uppercase tracking-[0.2em] text-muted">
                        Beauty & Fragrance
                      </p>
                    </div>

                  </div>
                )}

              </div>
            </div>

            {/* Image Label */}
            <div className="relative z-10 mt-5 flex items-center justify-center gap-3 text-[9px] font-semibold uppercase tracking-[0.2em] text-muted">
              <span className="h-px w-7 bg-primary/40" />
              A World of Beauty
              <span className="h-px w-7 bg-primary/40" />
            </div>

          </motion.div>

        </div>
      </section>

      {/* ================================================== */}
      {/* GALLERY */}
      {/* ================================================== */}

      {hasGallery && (
        <section className="relative overflow-hidden border-t border-line/60 bg-white py-16 sm:py-20 lg:py-24">

          {/* Background Details */}
          <div className="pointer-events-none absolute -end-40 top-20 h-96 w-96 rounded-full bg-blush/60 blur-[130px]" />

          <div className="relative mx-auto max-w-container px-4 lg:px-8">

            {/* Gallery Header */}
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="mx-auto max-w-2xl text-center"
            >

              <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-burgundy">
                <Sparkles className="h-3.5 w-3.5" />
                {ar ? "تابع رحلتنا" : "Follow Our Journey"}
              </span>

              <h2 className="mt-4 font-serif text-3xl font-semibold text-ink sm:text-4xl md:text-5xl">
                {ar ? "لمحة عن عالمنا" : "A Glimpse Into Our World"}
              </h2>

              <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-muted sm:text-base">
                {ar ? `اكتشف اللحظات والتفاصيل والتجارب التي تميز ${storeName}.` : <>Explore the moments, details and experiences that make{" "}{storeName} special.</>}
              </p>

              <div className="mx-auto mt-6 h-[2px] w-12 bg-burgundy" />

            </motion.div>

            {/* Gallery Carousel */}
            <div className="relative mx-auto mt-12 max-w-6xl sm:mt-16">

              {/* Previous */}
              <button
                type="button"
                className="about-gallery-prev absolute -start-3 top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white text-burgundy shadow-md transition-all duration-300 hover:scale-105 hover:border-burgundy hover:bg-burgundy hover:text-white md:flex lg:-start-5"
                aria-label={ar ? "السابق" : "Previous"}
              >
                <DirectionalArrow variant="chevron-prev" className="h-5 w-5" />
              </button>

              {/* Next */}
              <button
                type="button"
                className="about-gallery-next absolute -end-3 top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white text-burgundy shadow-md transition-all duration-300 hover:scale-105 hover:border-burgundy hover:bg-burgundy hover:text-white md:flex lg:-end-5"
                aria-label={ar ? "التالي" : "Next"}
              >
                <DirectionalArrow variant="chevron-next" className="h-5 w-5" />
              </button>

              <AboutGallery
                images={galleryImages}
                storeName={storeName}
              />

            </div>

            {/* Instagram CTA */}
            {instagramUrl && (
              <div className="mt-12 flex justify-center">

                <Button
                  asChild
                  size="lg"
                  className="group h-auto rounded-full bg-burgundy px-7 py-5 text-[10px] font-bold uppercase tracking-[0.14em] text-white shadow-luxury-sm transition-all duration-300 hover:-translate-y-1 hover:bg-primary hover:shadow-lg sm:px-9"
                >
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {/* Instagram SVG */}
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="me-2"
                    >
                      <rect
                        width="20"
                        height="20"
                        x="2"
                        y="2"
                        rx="5"
                        ry="5"
                      />
                      <circle cx="12" cy="12" r="4" />
                      <circle
                        cx="18"
                        cy="6"
                        r="0.5"
                        fill="currentColor"
                      />
                    </svg>

                    {ar ? "تابعنا على إنستغرام" : "Follow on Instagram"}

                    <DirectionalArrow variant="next" hoverShift="group" className="ms-2 h-3.5 w-3.5" />
                  </a>
                </Button>

              </div>
            )}

          </div>
        </section>
      )}

      {/* ================================================== */}
      {/* CONTACT SECTION */}
      {/* ================================================== */}

      <section className="relative overflow-hidden bg-canvas py-16 sm:py-20 lg:py-24">

        {/* Background Decoration */}
        <div className="pointer-events-none absolute -start-40 bottom-0 h-96 w-96 rounded-full bg-blush/70 blur-[130px]" />

        <div className="relative mx-auto max-w-container px-4 lg:px-8">

          {/* Section Heading */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-10 text-center sm:mb-14"
          >

            <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-burgundy">
              <Mail className="h-3.5 w-3.5" />
              We Are Here for You
            </span>

            <h2 className="mt-4 font-serif text-3xl font-semibold text-ink sm:text-4xl md:text-5xl">
              Let&apos;s Talk
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-muted">
              Have a question or need help choosing the right product?
              Our team is happy to help.
            </p>

            <div className="mx-auto mt-6 h-[2px] w-12 bg-burgundy" />

          </motion.div>

          {/* Contact Card */}
          <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[28px] border border-line/70 bg-white shadow-luxury-sm md:grid-cols-2">

            {/* ================================================== */}
            {/* LEFT: CONTACT INFORMATION */}
            {/* ================================================== */}

            <div className="relative isolate flex flex-col justify-between overflow-hidden bg-burgundy p-7 text-white sm:p-9 lg:p-11">

              {/* Decorative Elements */}
              <div className="pointer-events-none absolute -end-24 -top-24 h-72 w-72 rounded-full border border-white/10" />

              <div className="pointer-events-none absolute -end-12 -top-12 h-48 w-48 rounded-full border border-white/10" />

              <div className="pointer-events-none absolute -bottom-32 -start-20 h-72 w-72 rounded-full bg-primary/30 blur-3xl" />

              <div className="relative z-10">

                {/* Contact Icon */}
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/20 bg-white/10">
                  <Mail className="h-6 w-6 text-blush" />
                </div>

                <span className="mt-8 block text-[10px] font-bold uppercase tracking-[0.2em] text-blush">
                  {ar ? "تواصل معنا" : "Get in Touch"}
                </span>

                <h3 className="mt-3 font-serif text-3xl font-semibold leading-tight text-white sm:text-4xl">
                  {ar ? "يسعدنا سماعك" : "We'd Love to Hear From You"}
                </h3>

                <p className="mt-5 max-w-sm text-sm leading-8 text-white/65">
                  {ar
                    ? "هل لديك سؤال أو تحتاج مساعدة أو تريد معرفة المزيد عن تشكيلتنا؟ يسعدنا تواصلك معنا."
                    : "Have a question, need assistance, or simply want to know more about our collection? Get in touch with us."}
                </p>

              </div>

              {/* Contact Details */}
              <div className="relative z-10 mt-10 space-y-5 border-t border-white/15 pt-8">

                {phone && (
                  <a
                    href={`tel:${phone}`}
                    className="group flex items-center gap-4 text-sm transition-colors hover:text-blush"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 transition-colors group-hover:bg-white/20">
                      <Phone className="h-4 w-4 text-blush" />
                    </div>

                    <span className="break-all text-white/85 group-hover:text-white">
                      {phone}
                    </span>
                  </a>
                )}

                {email && (
                  <a
                    href={`mailto:${email}`}
                    className="group flex items-center gap-4 text-sm transition-colors hover:text-blush"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 transition-colors group-hover:bg-white/20">
                      <Mail className="h-4 w-4 text-blush" />
                    </div>

                    <span className="break-all text-white/85 group-hover:text-white">
                      {email}
                    </span>
                  </a>
                )}

                {address && (
                  <div className="flex items-start gap-4 text-sm">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10">
                      <MapPin className="h-4 w-4 text-blush" />
                    </div>

                    <span className="pt-2 leading-relaxed text-white/80">
                      {address}
                    </span>
                  </div>
                )}

              </div>

              {/* Social Links */}
              {(instagramUrl || facebookUrl || whatsappUrl) && (
                <div className="relative z-10 mt-9 border-t border-white/15 pt-7">

                  <p className="mb-4 text-[9px] font-bold uppercase tracking-[0.2em] text-blush">
                    Connect With Us
                  </p>

                  <div className="flex items-center gap-3">

                    {/* Instagram */}
                    {instagramUrl && (
                      <a
                        href={instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Instagram"
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-all duration-300 hover:border-white hover:bg-white hover:text-burgundy"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect
                            width="20"
                            height="20"
                            x="2"
                            y="2"
                            rx="5"
                            ry="5"
                          />
                          <circle cx="12" cy="12" r="4" />
                          <circle
                            cx="18"
                            cy="6"
                            r="0.5"
                            fill="currentColor"
                          />
                        </svg>
                      </a>
                    )}

                    {/* Facebook */}
                    {facebookUrl && (
                      <a
                        href={facebookUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Facebook"
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-all duration-300 hover:border-white hover:bg-white hover:text-burgundy"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                        >
                          <path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.8-.1-1.7-.2-2.5-.2-2.5 0-4.2 1.5-4.2 4.3v2.4H7.3v3.2h2.8V22z" />
                        </svg>
                      </a>
                    )}

                    {/* WhatsApp */}
                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="WhatsApp"
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-all duration-300 hover:border-white hover:bg-white hover:text-burgundy"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </a>
                    )}

                  </div>

                </div>
              )}

            </div>

            {/* ================================================== */}
            {/* RIGHT: CONTACT FORM */}
            {/* ================================================== */}

            <div className="p-6 sm:p-9 lg:p-11">

              <div className="mb-7">

                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                  {ar ? "أرسل لنا رسالة" : "Send Us a Message"}
                </span>

                <h3 className="mt-2 font-serif text-2xl font-semibold text-ink sm:text-3xl">
                  {ar ? "كيف يمكننا مساعدتك؟" : "How Can We Help?"}
                </h3>

                <p className="mt-3 text-xs leading-6 text-muted">
                  {ar ? "املأ النموذج وسيتواصل معك فريقنا." : "Fill in the form below and our team will get back to you."}
                </p>

              </div>

              <form
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-5"
              >

                {/* Name */}
                <div>
                  <Label
                    htmlFor="name"
                    className="text-[11px] font-semibold text-ink"
                  >
                    {ar ? "الاسم" : "Name"} *
                  </Label>

                  <Input
                    id="name"
                    {...register("name")}
                    placeholder={ar ? "اسمك بالكامل" : "Your full name"}
                    dir={ar ? "rtl" : "ltr"}
                    className="mt-2 h-12 rounded-xl border-line bg-canvas/40 px-4 text-sm transition-colors placeholder:text-muted/60 focus-visible:border-primary focus-visible:ring-primary/15"
                  />

                  {errors.name && (
                    <p className="mt-1.5 text-xs text-red-600">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                {/* Email */}
                <div>
                  <Label
                    htmlFor="email"
                    className="text-[11px] font-semibold text-ink"
                  >
                    {ar ? "البريد الإلكتروني" : "Email"} *
                  </Label>

                  <Input
                    id="email"
                    type="email"
                    {...register("email")}
                    placeholder="you@example.com"
                    dir="ltr"
                    className="mt-2 h-12 rounded-xl border-line bg-canvas/40 px-4 text-sm transition-colors placeholder:text-muted/60 focus-visible:border-primary focus-visible:ring-primary/15"
                  />

                  {errors.email && (
                    <p className="mt-1.5 text-xs text-red-600">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                {/* Message */}
                <div>
                  <Label
                    htmlFor="message"
                    className="text-[11px] font-semibold text-ink"
                  >
                    {ar ? "الرسالة" : "Message"} *
                  </Label>

                  <Textarea
                    id="message"
                    rows={5}
                    {...register("message")}
                    placeholder={ar ? "كيف يمكننا مساعدتك؟" : "How can we help you?"}
                    dir={ar ? "rtl" : "ltr"}
                    className="mt-2 min-h-[140px] resize-y rounded-xl border-line bg-canvas/40 px-4 py-3 text-sm transition-colors placeholder:text-muted/60 focus-visible:border-primary focus-visible:ring-primary/15"
                  />

                  {errors.message && (
                    <p className="mt-1.5 text-xs text-red-600">
                      {errors.message.message}
                    </p>
                  )}
                </div>

                {/* Submit */}
                <Button
                  type="submit"
                  disabled={loading}
                  className="group h-12 w-full rounded-full bg-burgundy text-[10px] font-bold uppercase tracking-[0.16em] text-white shadow-luxury-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-primary hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    (ar ? "جارٍ الإرسال..." : "Sending...")
                  ) : (
                    <>
                      <span>{ar ? "إرسال الرسالة" : "Send Message"}</span>

                      <Send className="ms-2 h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                    </>
                  )}
                </Button>

                {/* Privacy Note */}
                <div className="flex items-center justify-center gap-2 pt-1 text-[10px] text-muted">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  {ar ? "نتعامل مع رسالتك بكل اهتمام." : "Your message is handled with care."}
                </div>

              </form>

            </div>
          </div>

          {/* ================================================== */}
          {/* STORE MAP */}
          {/* ================================================== */}

          {showMapSection && mapLocations.length > 0 && (
            <div
              id={STORE_MAP_ANCHOR}
              ref={mapSectionRef}
              className="mx-auto mt-12 max-w-5xl scroll-mt-8 sm:mt-16"
            >

              <div className="mb-7 text-center">

                <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-burgundy">
                  <MapPin className="h-3.5 w-3.5" />
                  {ar ? "زورونا" : "Find Us"}
                </span>

                <h3 className="mt-3 font-serif text-2xl font-semibold text-ink sm:text-3xl">
                  {ar ? "مواقعنا" : "Our Locations"}
                </h3>

                <p className="mt-3 text-sm text-muted">
                  Explore our store locations on the map.
                </p>

                <div className="mx-auto mt-5 h-[2px] w-10 bg-burgundy" />

              </div>

              <div className="overflow-hidden rounded-[24px] border border-line/70 bg-white p-1.5 shadow-luxury-sm sm:rounded-[30px] sm:p-2">
                <StoreMap
                  locations={mapLocations}
                  initialLocationId={locationParam}
                />
              </div>

            </div>
          )}

        </div>
      </section>

    </div>
  );
}
