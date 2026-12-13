
"use client";

import { useState } from "react";
import { useLocale } from "next-intl";
import { ChevronDown, HelpCircle, Sparkles } from "lucide-react";

interface FaqItem {
  question: string;
  questionAr: string;
  answer: string;
  answerAr: string;
}

const FAQS: FaqItem[] = [
  {
    question: "How does Cash on Delivery (COD) work?",
    questionAr: "كيف يعمل الدفع عند الاستلام؟",
    answer:
      "All orders on POTION are paid exclusively via Cash on Delivery. You do not enter any credit card or online payment details. Simply enter your delivery address and mobile number at checkout; you inspect your package and pay the exact order total in cash directly to the courier upon delivery.",
    answerAr:
      "جميع الطلبات في POTION تُدفع حصريًا عند الاستلام دون الحاجة لبطاقة ائتمان. أدخل عنوانك ورقم هاتفك عند إتمام الطلب، وافحص طردك وادفع الإجمالي نقدًا لمندوب التوصيل.",
  },
  {
    question: "How is the delivery fee calculated?",
    questionAr: "كيف تُحتسب رسوم الشحن؟",
    answer:
      "Delivery fees are set transparently per Egyptian governorate and added directly to your order summary at checkout. Shipping is never hidden and never free; Cairo & Giza typically deliver within 24–48 hours, while Alexandria, Delta and Upper Egypt arrive within 2–4 business days.",
    answerAr:
      "تُحدد رسوم الشحن بشفافية حسب كل محافظة في مصر وتُضاف مباشرة إلى ملخص الطلب. تصل طلبات القاهرة والجيزة عادةً خلال 24-48 ساعة، والإسكندرية والدلتا والصعيد خلال 2-4 أيام عمل.",
  },
  {
    question: "Are your partner-brand perfumes 100% original?",
    questionAr: "هل عطور العلامات الشريكة أصلية 100%؟",
    answer:
      "Yes, absolutely. POTION carries authentic, factory-sealed perfumes from esteemed original houses (including Musal Assaf, Abraq, and others). We never sell counterfeit, replica, or tester grades. Every bottle arrives with its genuine batch codes and original manufacturer packaging.",
    answerAr:
      "نعم بالتأكيد. توفر POTION عطورًا أصلية مختومة من المصنع من أرقى الدور العالمية والمحلية، ولا نبيع أي تقليد أو عبوات تجريبية مفتوحة، وتصل كل زجاجة برقم التشغيلة الأصلي.",
  },
  {
    question: "What is the POTION House Line?",
    questionAr: "ما هو خط إنتاج POTION الخاص؟",
    answer:
      "POTION manufactures its own exclusive line of perfumes, advanced skincare, and hair & body elixirs right here in Egypt. We formulate with premium imported fragrance oils and skin-tested active ingredients to provide world-class luxury at honest Egyptian prices.",
    answerAr:
      "تصنع POTION خطها الحصري من العطور ومنتجات العناية بالبشرة والشعر والجسم في مصر بزيوت عطرية مستوردة ومكونات فعالة مختبرة لتقديم فخامة عالمية بأسعار عادلة.",
  },
  {
    question: "How do Bundles work and what are the savings?",
    questionAr: "كيف تعمل الباقات وما نسبة التوفير؟",
    answer:
      "Bundles are curated multi-product sets (combining complementary perfumes or complete care routines). When buying a bundle, each item inside is discounted proportionally, guaranteeing that the total price is strictly lower than purchasing each item separately.",
    answerAr:
      "المجموعات هي باقات منتقاة تضم عدة منتجات متكاملة بخصم مضمون يجعل السعر الإجمالي أقل من شراء كل منتج منفردًا.",
  },
  {
    question: "Can I inspect my order before paying?",
    questionAr: "هل يمكنني معاينة الطلب قبل الدفع؟",
    answer:
      "Yes. The courier will hand you the package upon arrival. If the parcel appears damaged or does not match what you ordered, you can refuse the shipment immediately without paying anything.",
    answerAr:
      "نعم، يمكنك معاينة الطرد عند الاستلام، وإذا ظهر أي تلف أو عدم مطابقة يمكنك رفض الشحنة فورًا دون دفع أي مبلغ.",
  },
];

export function FaqSection() {
  const locale = useLocale();
  const ar = locale === "ar";
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section className="relative overflow-hidden bg-canvas py-16 md:py-20 lg:py-24">

      {/* Decorative Background */}
      <div className="pointer-events-none absolute -end-32 top-10 h-80 w-80 rounded-full bg-blush/30 blur-3xl" />
      <div className="pointer-events-none absolute -start-32 bottom-0 h-80 w-80 rounded-full bg-primary/[0.04] blur-3xl" />

      <div className="relative mx-auto max-w-container px-4 lg:px-8">

        {/* ================================================== */}
        {/* SECTION HEADER */}
        {/* ================================================== */}
        <div className="mx-auto mb-12 max-w-2xl text-center lg:mb-14">

          <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-blush/50 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
            <HelpCircle className="h-3.5 w-3.5" />
            {ar ? "ضمان الجودة والأسئلة الشائعة" : "Quality Promise & FAQ"}
          </span>

          <h2 className="mt-5 font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl lg:text-5xl">
            {ar ? "إجابات عن أمور" : "A Few Things"}
            <span className="block font-normal italic text-primary">
              {ar ? "تود معرفتها" : "Worth Knowing"}
            </span>
          </h2>

          <div className="mt-5 flex items-center justify-center gap-3">
            <span className="h-px w-9 bg-primary/40" />
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span className="h-px w-9 bg-primary/40" />
          </div>

          <p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-muted">
            {ar
              ? "كل ما تحتاج إلى معرفته عن التسوق وأصالة المنتجات والتوصيل في مصر والدفع عند الاستلام."
              : "Everything you need to know about shopping, authenticity, Egyptian delivery, and payment on delivery."}
          </p>

        </div>

        {/* ================================================== */}
        {/* FAQ ACCORDION */}
        {/* ================================================== */}
        <div className="mx-auto max-w-4xl">

          <div className="space-y-3">

            {FAQS.map((faq, idx) => {
              const isOpen = openIndex === idx;
              const answerId = `faq-answer-${idx}`;
              const questionId = `faq-question-${idx}`;

              return (
                <div
                  key={idx}
                  className={`group relative overflow-hidden rounded-2xl border transition-all duration-300 ${
                    isOpen
                      ? "border-primary/25 bg-surface shadow-luxury-sm"
                      : "border-line/70 bg-white hover:border-primary/20 hover:shadow-sm"
                  }`}
                >

                  {/* Active Side Accent */}
                  <div
                    className={`absolute inset-y-0 start-0 w-1 bg-burgundy transition-opacity duration-300 ${
                      isOpen ? "opacity-100" : "opacity-0"
                    }`}
                  />

                  {/* Question Button */}
                  <button
                    id={questionId}
                    type="button"
                    onClick={() => toggle(idx)}
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                    className="flex w-full items-center gap-4 p-4 text-start transition-colors sm:gap-5 sm:p-5 lg:p-6"
                  >

                    {/* Question Number */}
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-serif text-sm font-semibold transition-all duration-300 sm:h-10 sm:w-10 ${
                        isOpen
                          ? "bg-burgundy text-white shadow-sm"
                          : "bg-blush/50 text-primary group-hover:bg-blush"
                      }`}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </span>

                    {/* Question Text */}
                    <span
                      className={`min-w-0 flex-1 font-serif text-base font-semibold leading-relaxed transition-colors duration-300 sm:text-lg ${
                        isOpen ? "text-burgundy" : "text-ink"
                      }`}
                    >
                      {locale === "ar" ? faq.questionAr : faq.question}
                    </span>

                    {/* Toggle Icon */}
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                        isOpen
                          ? "rotate-180 border-burgundy bg-burgundy text-white"
                          : "border-line bg-canvas text-muted group-hover:border-primary/30 group-hover:text-primary"
                      }`}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </span>

                  </button>

                  {/* Answer - Animated Accordion */}
                  <div
                    id={answerId}
                    role="region"
                    aria-labelledby={questionId}
                    aria-hidden={!isOpen}
                    className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${
                      isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    }`}
                  >
                    <div className="overflow-hidden">

                      <div className="mx-4 border-t border-line/70 sm:mx-6" />

                      <div
                        className={`px-4 pb-5 pt-4 ps-[68px] transition-opacity duration-300 sm:px-6 sm:pb-6 sm:ps-[76px] ${
                          isOpen ? "opacity-100" : "opacity-0"
                        }`}
                      >
                        <p className="max-w-3xl text-xs leading-7 text-muted sm:text-sm sm:leading-8">
                          {locale === "ar" ? faq.answerAr : faq.answer}
                        </p>
                      </div>

                    </div>
                  </div>

                </div>
              );
            })}

          </div>

          {/* Bottom Note */}
          <div className="mt-10 flex flex-col items-center justify-center gap-3 border-t border-line/70 pt-8 text-center">

            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-primary/15 bg-blush/50">
              <Sparkles className="h-4 w-4 text-primary" />
            </div>

            <p className="font-serif text-lg font-semibold text-ink">
              {ar ? "تجربتك تهمنا." : "Your experience matters to us."}
            </p>

            <p className="text-xs text-muted">
              {ar ? "POTION — جمال مختار بعناية." : "POTION — Beauty, thoughtfully curated."}
            </p>

          </div>

        </div>
      </div>
    </section>
  );
}
