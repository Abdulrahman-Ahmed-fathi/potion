"use client";

import { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";

interface FaqItem {
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    question: "How does Cash on Delivery (COD) work?",
    answer:
      "All orders on POTION are paid exclusively via Cash on Delivery. You do not enter any credit card or online payment details. Simply enter your delivery address and mobile number at checkout; you inspect your package and pay the exact order total in cash directly to the courier upon delivery.",
  },
  {
    question: "How is the delivery fee calculated?",
    answer:
      "Delivery fees are set transparently per Egyptian governorate and added directly to your order summary at checkout. Shipping is never hidden and never free; Cairo & Giza typically deliver within 24–48 hours, while Alexandria, Delta and Upper Egypt arrive within 2–4 business days.",
  },
  {
    question: "Are your partner-brand perfumes 100% original?",
    answer:
      "Yes, absolutely. POTION carries authentic, factory-sealed perfumes from esteemed original houses (including Musal Assaf, Abraq, and others). We never sell counterfeit, replica, or tester grades. Every bottle arrives with its genuine batch codes and original manufacturer packaging.",
  },
  {
    question: "What is the POTION House Line?",
    answer:
      "POTION manufactures its own exclusive line of perfumes, advanced skincare, and hair & body elixirs right here in Egypt. We formulate with premium imported fragrance oils and skin-tested active ingredients to provide world-class luxury at honest Egyptian prices.",
  },
  {
    question: "How do Bundles work and what are the savings?",
    answer:
      "Bundles are curated multi-product sets (combining complementary perfumes or complete care routines). When buying a bundle, each item inside is discounted proportionally, guaranteeing that the total price is strictly lower than purchasing each item separately.",
  },
  {
    question: "Can I inspect my order before paying?",
    answer:
      "Yes. The courier will hand you the package upon arrival. If the parcel appears damaged or does not match what you ordered, you can refuse the shipment immediately without paying anything.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section className="bg-canvas/40 py-16 lg:py-24">
      <div className="mx-auto max-w-container px-4 lg:px-8">
        <div className="mx-auto max-w-3xl text-center mb-12">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary bg-primary/10 px-3.5 py-1 rounded-full">
            <HelpCircle className="h-3.5 w-3.5 text-primary" />
            Quality Promise & FAQ
          </span>
          <h2 className="font-sans font-bold text-3xl sm:text-4xl lg:text-5xl font-bold text-black mt-3 tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-xs sm:text-sm text-black/60 mt-2 max-w-lg mx-auto">
            Everything you need to know about shopping, authenticity, Egyptian delivery, and payment on delivery.
          </p>
        </div>

        <div className="mx-auto max-w-3xl space-y-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="overflow-hidden rounded-2xl border border-line bg-white transition-all shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => toggle(idx)}
                  className="flex w-full items-center justify-between p-5 text-left transition-colors hover:bg-canvas/20"
                  aria-expanded={isOpen}
                >
                  <span className="font-sans font-bold text-base sm:text-lg font-bold text-black pr-4">
                    {faq.question}
                  </span>
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-canvas transition-transform duration-200 ${
                      isOpen ? "rotate-180 bg-primary/15 text-primary" : "text-black/50"
                    }`}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-black/70 leading-relaxed border-t border-line/40 animate-in fade-in-50 duration-200">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
