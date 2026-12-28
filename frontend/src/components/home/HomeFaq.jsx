import React, { useState } from 'react';
import { ChevronDown, MessageCircle } from 'lucide-react';
import { buildFaqItems } from './homeData';
import { sectionContainer } from './homeStyles';

const HomeFaq = ({ programmeName, initiative, coordination }) => {
  const [openIndex, setOpenIndex] = useState(0);
  const items = buildFaqItems({ programmeName, initiative, coordination });

  return (
    <section
      id="faq"
      className="relative scroll-mt-24 border-t border-emerald-950/[0.06] bg-[#F5F6F1] py-20 sm:py-24"
    >
      <div className={`${sectionContainer} grid gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-14`}>
        <div data-reveal>
          <p className="section-eyebrow">
            <span className="h-px w-6 bg-naatal-green/50" aria-hidden="true" />
            Questions fréquentes
          </p>
          <h2 className="mt-4 text-balance font-display text-3xl font-extrabold tracking-tight text-naatal-ink sm:text-4xl">
            Tout savoir avant de{' '}
            <span className="font-serif font-medium italic text-naatal-green">
              rejoindre le programme.
            </span>
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-slate-600">
            Une question sur le programme, votre compte ou Green Rewards ? Voici les réponses aux
            demandes les plus courantes.
          </p>

          <div className="mt-8 flex items-start gap-4 rounded-2xl border border-emerald-950/[0.07] bg-white p-5 shadow-soft">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-naatal-green-light text-naatal-green-dark">
              <MessageCircle size={20} />
            </span>
            <div>
              <p className="font-display text-sm font-bold text-naatal-ink">
                Besoin d’un accompagnement ?
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                La coordination du programme ({coordination}) vous accompagne dans vos démarches et
                la prise en main de la plateforme.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3" data-reveal style={{ '--reveal-delay': '120ms' }}>
          {items.map((item, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={item.question}
                className={`overflow-hidden rounded-2xl border bg-white transition-all duration-300 ${
                  isOpen
                    ? 'border-naatal-green/25 shadow-card'
                    : 'border-emerald-950/[0.07] shadow-soft hover:border-naatal-green/20'
                }`}
              >
                <h3>
                  <button
                    type="button"
                    id={`faq-button-${index}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${index}`}
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-naatal-green/20 sm:px-6"
                  >
                    <span className="font-display text-[15.5px] font-bold leading-snug tracking-tight text-naatal-ink sm:text-base">
                      {item.question}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${
                        isOpen
                          ? 'rotate-180 bg-naatal-green text-white'
                          : 'bg-emerald-50 text-naatal-green-dark'
                      }`}
                    >
                      <ChevronDown size={16} />
                    </span>
                  </button>
                </h3>
                <div
                  id={`faq-panel-${index}`}
                  role="region"
                  aria-labelledby={`faq-button-${index}`}
                  hidden={!isOpen}
                  className="animate-fade-in"
                >
                  <p className="px-5 pb-5 text-sm leading-relaxed text-slate-600 sm:px-6 sm:pb-6">
                    {item.answer}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default HomeFaq;
