import React, { useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useProgramme } from '../context/ProgrammeContext';
import { useCampaign } from '../context/CampaignContext';
import { DEFAULT_PROGRAMME } from '../components/home/homeData';
import HomeHeader from '../components/home/HomeHeader';
import HomeHero from '../components/home/HomeHero';
import HomeObjectives from '../components/home/HomeObjectives';
import HomePillars from '../components/home/HomePillars';
import HomePlatform from '../components/home/HomePlatform';
import HomeRewards from '../components/home/HomeRewards';
import HomeParticipate from '../components/home/HomeParticipate';
import HomeFaq from '../components/home/HomeFaq';
import HomeFooter from '../components/home/HomeFooter';

// Révèle les sections en douceur à leur entrée dans le viewport.
// Les sections ajoutées dynamiquement (objectifs chargés depuis l'API) sont
// également observées grâce au MutationObserver.
const useScrollReveal = (rootRef) => {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    root.classList.add('home-reveal-ready');

    if (reduceMotion || typeof IntersectionObserver === 'undefined') {
      root.querySelectorAll('[data-reveal]').forEach((element) => {
        element.classList.add('is-visible');
      });
      return () => root.classList.remove('home-reveal-ready');
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );

    const observePending = () => {
      root.querySelectorAll('[data-reveal]:not(.is-visible)').forEach((element) => {
        observer.observe(element);
      });
    };

    observePending();

    const mutationObserver = new MutationObserver(observePending);
    mutationObserver.observe(root, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
      root.classList.remove('home-reveal-ready');
    };
  }, [rootRef]);
};

const Accueil = () => {
  const { user, isAdmin } = useAuth();
  const { programme, objectifs, loading: programmeLoading } = useProgramme();
  const { campagne, loading: campagneLoading } = useCampaign();
  const rootRef = useRef(null);
  useScrollReveal(rootRef);

  const programmeName = programme?.nom || DEFAULT_PROGRAMME.nom;
  const coordination = programme?.coordination || DEFAULT_PROGRAMME.coordination;
  const initiative = programme?.initiative || DEFAULT_PROGRAMME.initiative;
  const organisation = programme?.sigle || DEFAULT_PROGRAMME.sigle;
  const description = programme?.description || DEFAULT_PROGRAMME.description;
  const workspacePath = isAdmin ? '/tableau-de-bord' : '/interventions';

  useEffect(() => {
    document.title = `${programmeName} - Plateforme citoyenne de gestion environnementale`;
    return () => {
      document.title = 'NAATAL DAKAR - Plateforme intelligente de gestion environnementale';
    };
  }, [programmeName]);

  return (
    <div
      id="top"
      ref={rootRef}
      className="relative min-h-screen overflow-x-clip bg-[#F5F6F1] text-naatal-text"
    >
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-naatal-green-dark focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white focus:shadow-elevated focus:outline-none focus-visible:ring-4 focus-visible:ring-naatal-green/30"
      >
        Aller au contenu
      </a>

      <HomeHeader
        programmeName={programmeName}
        initiative={initiative}
        organisation={organisation}
        user={user}
        workspacePath={workspacePath}
      />

      <main id="contenu">
        <HomeHero
          user={user}
          workspacePath={workspacePath}
          programmeName={programmeName}
          initiative={initiative}
          description={description}
          campagne={campagne}
          campagneLoading={campagneLoading}
        />
        <HomeObjectives objectifs={objectifs} loading={programmeLoading} />
        <HomePillars programmeName={programmeName} />
        <HomePlatform />
        <HomeRewards user={user} />
        <HomeParticipate user={user} workspacePath={workspacePath} programmeName={programmeName} />
        <HomeFaq
          programmeName={programmeName}
          initiative={initiative}
          coordination={coordination}
        />
      </main>

      <HomeFooter
        programmeName={programmeName}
        initiative={initiative}
        organisation={organisation}
        coordination={coordination}
        user={user}
        workspacePath={workspacePath}
      />
    </div>
  );
};

export default Accueil;
