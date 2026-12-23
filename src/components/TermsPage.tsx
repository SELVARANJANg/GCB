import { useEffect, useState } from 'react';
import { ArrowLeft, Printer, ChevronRight } from 'lucide-react';
import { OFFICIAL_LOGO_ICON } from '../game/assets.ts';

interface TermsPageProps {
  onBack: () => void;
}

interface LegalSection {
  id: string;
  number: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

const EFFECTIVE_DATE = 'December 23, 2026';

const LEGAL_SECTIONS: LegalSection[] = [
  {
    id: 'acceptance',
    number: '1',
    title: 'Acceptance of Terms',
    paragraphs: [
      'Welcome to GAMURA Carom Board (GCB), created and maintained by Selvaranjan Ganthi. By accessing, opening, registering a profile on, or playing GAMURA Carom Board through any web browser, mobile device, tablet, or desktop computer, you agree to be bound by these Terms and Conditions.',
      'If you do not agree with any part of these Terms and Conditions, please discontinue use of the game immediately. Continued use of GAMURA Carom Board following updates to these terms constitutes your acceptance of the revised agreement.',
    ],
  },
  {
    id: 'ownership',
    number: '2',
    title: 'Developer & Game Ownership',
    paragraphs: [
      'GAMURA Carom Board (GCB), including its gameplay mechanics, visual interface, custom wooden board illustrations, procedural striker and coin designs, stickers, sound synthesis, and branding, is owned and operated by Selvaranjan Ganthi.',
      'Subject to your compliance with these terms, you are granted a limited, non-exclusive, non-transferable, revocable license to access and play GAMURA Carom Board solely for your personal, non-commercial entertainment.',
    ],
  },
  {
    id: 'accounts',
    number: '3',
    title: 'Player Profiles, GCB ID & Eligibility',
    paragraphs: [
      'You may play GAMURA Carom Board as a guest or register a local profile using your name and Gmail address to generate a unique GCB ID. Optional Google sign-in may also be used where configured.',
      'You agree to provide accurate, respectful display names and not impersonate another individual, brand, or organization. Your account details, earned coins, career stars, unlocked equipment, and match history are stored locally in your browser unless cloud authentication is explicitly configured by the site operator.',
    ],
    bullets: [
      'You are responsible for maintaining access to the device and browser storing your local GCB progress.',
      'Clearing browser site data or tapping Reset Progress permanently removes locally saved coins, equipment, and match history.',
      'GCB is intended for general audiences; younger players should obtain consent from a parent or legal guardian before entering personal information.',
    ],
  },
  {
    id: 'gameplay',
    number: '4',
    title: 'Game Modes, Fair Play & Tournament Rules',
    paragraphs: [
      'GAMURA Carom Board offers multiple gameplay modes including Disc Pool, Carrom, Freestyle, Practice, Tutorial, Lucky Shot, Career (30 progressive levels with solo challenges), local 2-player matches, and online Room Matches (1 vs 1 and 2 vs 2).',
      'All matches are governed by the built-in physics engine and referee rules. In Tournament Mode and Career Levels 21 through 30, the striker must fully cover or clear the baseline circles and must be struck forward. Automated scripts, exploits, or intentional interference with live matches are strictly prohibited.',
    ],
  },
  {
    id: 'virtual-currency',
    number: '5',
    title: 'Virtual Coins, Equipment & In-Game Rewards',
    paragraphs: [
      'Coins, Victory Chests, Lucky Wheel prizes, Lucky Shot payouts, daily streak bonuses, daily mission rewards, strikers, coin sets, boards, and striker upgrades (Power, Aim line, and Weight) exist solely within GAMURA Carom Board for entertainment and progression.',
    ],
    bullets: [
      'Virtual coins have no real-world monetary value and cannot be exchanged, redeemed, withdrawn, or converted into cash, goods, or services.',
      'Arena entry fees (Chennai, Mumbai, Dubai, Tokyo, and London) use virtual game coins only and do not constitute gambling or wagering of real currency.',
      'Selvaranjan Ganthi reserves the right to rebalance reward values, arena fees, and equipment costs to maintain fair gameplay.',
    ],
  },
  {
    id: 'rooms',
    number: '6',
    title: 'Room Matches, Chat & Community Conduct',
    paragraphs: [
      'When you create or join a Room Match, other participants in that room can view your chosen display name, GCB ID, team selection, shots, chat messages, and stickers. Your Gmail address is never displayed to other players in a room.',
      'You are solely responsible for the messages you transmit in room chat. Please keep conversations friendly and respectful. Only join rooms created by people you know and trust.',
    ],
    bullets: [
      'Do not share sensitive personal information such as passwords, home addresses, phone numbers, or financial details inside room chat.',
      'Harassment, hate speech, spam, abusive language, or illegal content is prohibited; room hosts may remove disruptive participants at any time.',
      'If a player disconnects during an active room match, a computer bot may temporarily assume control of that seat until the player reconnects.',
    ],
  },
  {
    id: 'privacy',
    number: '7',
    title: 'Privacy, Cloud Sync & Local Storage',
    paragraphs: [
      'GAMURA Carom Board is designed with respect for player privacy. The game contains no third-party advertising networks.',
      'Core game preferences—including sound settings, theme appearance (Auto, Light, or Dark), language (English, தமிழ், or हिंदी), touch sensitivity, GCB ID, and match history—are saved locally inside your browser storage. When you choose Continue with Google, Firebase Authentication, Firebase Analytics, and Cloud Firestore handle authentication, usage measurement, and optional cloud progress syncing across devices. Live Room Match messages are relayed only for the active room session via the room server or PeerJS and are removed when a room closes.',
    ],
  },
  {
    id: 'ip',
    number: '8',
    title: 'Intellectual Property',
    paragraphs: [
      'All rights, title, and interest in and to GAMURA Carom Board (GCB)—including names, logos, vector artwork, animated stickers, audio effects, layout systems, and source code—remain the exclusive property of Selvaranjan Ganthi, except where third-party open-source software components or trademarks (such as Google sign-in marks) belong to their respective owners.',
      'You may not copy, resell, redistribute, reverse engineer, or commercially exploit the game without prior written permission from the developer.',
    ],
  },
  {
    id: 'disclaimer',
    number: '9',
    title: 'Disclaimers & Limitation of Liability',
    paragraphs: [
      'GAMURA Carom Board is provided on an “as is” and “as available” basis without warranties of any kind, whether express or implied, including merchantability, fitness for a particular purpose, uninterrupted availability, or error-free operation.',
      'To the fullest extent permitted by applicable law, Selvaranjan Ganthi shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of locally saved progress, temporary network interruptions in Room Matches, or device compatibility issues.',
    ],
  },
  {
    id: 'modifications',
    number: '10',
    title: 'Changes to These Terms & the Game',
    paragraphs: [
      'We may update these Terms and Conditions from time to time to reflect new features, gameplay improvements, legal requirements, or security enhancements. When updates are published, the Effective Date at the top of this page will be revised accordingly.',
      'We may also modify, pause, or discontinue any portion of the game, including specific arenas, reward mechanics, or online room features, at any time with or without prior notice.',
    ],
  },
  {
    id: 'law',
    number: '11',
    title: 'Governing Law & Disputes',
    paragraphs: [
      'These Terms and Conditions are governed by and construed in accordance with applicable laws, without regard to conflict-of-law principles. Any concern or dispute arising from your use of GAMURA Carom Board should first be raised directly with the developer so we can work toward a prompt and fair resolution.',
    ],
  },
  {
    id: 'contact',
    number: '12',
    title: 'Contact Information',
    paragraphs: [
      'If you have questions, feedback, bug reports, or legal inquiries regarding GAMURA Carom Board (GCB) or these Terms and Conditions, please reach out directly:',
    ],
    bullets: [
      'Developer: Selvaranjan Ganthi',
      'Application: GAMURA Carom Board (GCB)',
      'Email: gamurabrowser@gmail.com',
    ],
  },
];

export default function TermsPage({ onBack }: TermsPageProps) {
  const [activeId, setActiveId] = useState<string>(LEGAL_SECTIONS[0].id);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Terms & Conditions — GAMURA Carom Board (GCB)';
    window.scrollTo(0, 0);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-96px 0px -60% 0px', threshold: 0.1 }
    );

    LEGAL_SECTIONS.forEach((sec) => {
      const el = document.getElementById(sec.id);
      if (el) observer.observe(el);
    });

    return () => {
      document.title = prevTitle;
      observer.disconnect();
    };
  }, []);

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setActiveId(id);
    }
  };

  return (
    <div className="legal-page min-h-screen w-full bg-[#ffffff] text-[#1d1d1f] dark:bg-[#000000] dark:text-[#f5f5f7]">
      {/* Apple Legal-inspired frosted global navigation bar */}
      <header className="legal-no-print sticky top-0 z-30 border-b border-[#d2d2d7]/70 bg-[#ffffff]/80 backdrop-blur-xl dark:border-[#38383a]/80 dark:bg-[#000000]/80">
        <div className="mx-auto flex h-12 max-w-[1024px] items-center justify-between gap-4 px-5 sm:px-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-[14px] font-medium text-[#0066cc] transition-opacity hover:opacity-75 dark:text-[#2997ff]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2} />
            <span>Back to Game</span>
          </button>

          <a
            href="/terms"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-2 whitespace-nowrap text-[14px] font-semibold tracking-[-0.01em] text-[#1d1d1f] dark:text-[#f5f5f7]"
          >
            <img
              src={OFFICIAL_LOGO_ICON}
              alt="GAMURA Carom Board"
              className="h-6 w-6 shrink-0 object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.2)]"
              draggable={false}
            />
            <span>GAMURA Legal</span>
          </a>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-[14px] font-normal text-[#1d1d1f]/80 transition-colors hover:text-[#1d1d1f] dark:text-[#f5f5f7]/80 dark:hover:text-[#f5f5f7]"
          >
            <Printer className="h-4 w-4" strokeWidth={1.8} />
            <span className="hidden sm:inline">Print</span>
          </button>
        </div>
      </header>

      {/* Secondary local title ribbon matching apple.com/legal */}
      <div className="border-b border-[#d2d2d7]/60 bg-[#f5f5f7]/60 dark:border-[#38383a]/70 dark:bg-[#1c1c1e]/60">
        <div className="mx-auto flex max-w-[1024px] flex-col gap-1 px-5 py-10 sm:px-8 sm:py-14">
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#6e6e73] dark:text-[#98989f]">
            <span>GAMURA Carom Board</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Legal</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="text-[#1d1d1f] dark:text-[#f5f5f7]">Terms and Conditions</span>
          </div>
          <h1
            className="mt-3 text-[clamp(2rem,4.5vw,3.15rem)] font-semibold leading-[1.08] tracking-[-0.025em] text-[#1d1d1f] dark:text-[#f5f5f7]"
            style={{ textWrap: 'balance' }}
          >
            Terms and Conditions
          </h1>
          <p className="mt-2 max-w-[65ch] text-[17px] leading-[1.47] text-[#6e6e73] dark:text-[#a1a1a6]">
            GAMURA Carom Board (GCB) · Effective {EFFECTIVE_DATE}
          </p>
        </div>
      </div>

      {/* Main editorial layout: sticky Apple-style TOC on desktop + readable legal prose */}
      <main className="mx-auto max-w-[1024px] px-5 py-10 sm:px-8 sm:py-14">
        {/* Mobile section quick jump */}
        <div className="legal-no-print mb-8 lg:hidden">
          <label
            htmlFor="legal-jump"
            className="mb-2 block text-[13px] font-medium text-[#6e6e73] dark:text-[#98989f]"
          >
            Jump to section
          </label>
          <select
            id="legal-jump"
            value={activeId}
            onChange={(e) => jumpTo(e.target.value)}
            className="w-full rounded-xl border border-[#d2d2d7] bg-[#f5f5f7] px-3.5 py-2.5 text-[15px] text-[#1d1d1f] outline-none focus:border-[#0066cc] dark:border-[#38383a] dark:bg-[#1c1c1e] dark:text-[#f5f5f7] dark:focus:border-[#2997ff]"
          >
            {LEGAL_SECTIONS.map((sec) => (
              <option key={sec.id} value={sec.id}>
                {sec.number}. {sec.title}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16">
          {/* Desktop side Table of Contents */}
          <aside className="legal-no-print hidden lg:block">
            <nav aria-label="Terms sections" className="sticky top-20 space-y-1">
              <p className="mb-3 px-2.5 text-[12px] font-semibold tracking-[0.02em] text-[#6e6e73] dark:text-[#98989f]">
                On this page
              </p>
              {LEGAL_SECTIONS.map((sec) => {
                const isActive = activeId === sec.id;
                return (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      jumpTo(sec.id);
                    }}
                    className={`block rounded-lg px-2.5 py-1.5 text-[13px] leading-[1.35] transition-colors ${
                      isActive
                        ? 'bg-[#f5f5f7] font-semibold text-[#1d1d1f] dark:bg-[#1c1c1e] dark:text-[#f5f5f7]'
                        : 'text-[#6e6e73] hover:text-[#1d1d1f] dark:text-[#98989f] dark:hover:text-[#f5f5f7]'
                    }`}
                  >
                    {sec.number}. {sec.title}
                  </a>
                );
              })}
            </nav>
          </aside>

          {/* Editorial prose column */}
          <article className="max-w-[70ch] space-y-10">
            <p className="text-[17px] leading-[1.6] text-[#1d1d1f] dark:text-[#e5e5ea]">
              These Terms and Conditions govern your access to and use of{' '}
              <strong className="font-semibold">GAMURA Carom Board (GCB)</strong>, an interactive
              digital carrom game created by{' '}
              <strong className="font-semibold">Selvaranjan Ganthi</strong>. Please read them
              carefully before playing.
            </p>

            <div className="divide-y divide-[#d2d2d7]/70 dark:divide-[#38383a]/80">
              {LEGAL_SECTIONS.map((sec) => (
                <section
                  key={sec.id}
                  id={sec.id}
                  className="scroll-mt-20 py-8 first:pt-2"
                >
                  <h2 className="text-[22px] font-semibold leading-[1.25] tracking-[-0.015em] text-[#1d1d1f] dark:text-[#f5f5f7]">
                    {sec.number}. {sec.title}
                  </h2>

                  <div className="mt-4 space-y-4 text-[16px] leading-[1.65] text-[#424245] dark:text-[#d1d1d6]">
                    {sec.paragraphs.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </div>

                  {sec.bullets && sec.bullets.length > 0 && (
                    <ul className="mt-4 space-y-2.5 pl-5 text-[16px] leading-[1.6] text-[#424245] dark:text-[#d1d1d6]">
                      {sec.bullets.map((b, i) => (
                        <li key={i} className="list-disc pl-1 marker:text-[#86868b]">
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            {/* Clean Apple-style summary notice */}
            <div className="rounded-2xl bg-[#f5f5f7] p-6 sm:p-8 dark:bg-[#1c1c1e]">
              <h3 className="text-[17px] font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                Thank you for playing GAMURA Carom Board.
              </h3>
              <p className="mt-2 text-[15px] leading-[1.55] text-[#6e6e73] dark:text-[#a1a1a6]">
                Questions about these terms? Contact Selvaranjan Ganthi at{' '}
                <a
                  href="mailto:gamurabrowser@gmail.com"
                  className="text-[#0066cc] hover:underline dark:text-[#2997ff]"
                >
                  gamurabrowser@gmail.com
                </a>
                .
              </p>
              <div className="legal-no-print mt-5 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onBack}
                  className="cursor-pointer rounded-full bg-[#0071e3] px-5 py-2.5 text-[14px] font-medium text-white transition-opacity hover:opacity-90"
                >
                  Return to GAMURA Carom Board
                </button>
              </div>
            </div>
          </article>
        </div>
      </main>

      {/* Quiet Apple-style footer */}
      <footer className="border-t border-[#d2d2d7]/70 bg-[#f5f5f7] text-[12px] text-[#6e6e73] dark:border-[#38383a]/70 dark:bg-[#111113] dark:text-[#98989f]">
        <div className="mx-auto flex max-w-[1024px] flex-col gap-3 px-5 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>Copyright © 2026 Selvaranjan Ganthi · GAMURA Carom Board (GCB). All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <span>Effective {EFFECTIVE_DATE}</span>
            <span aria-hidden="true">·</span>
            <a
              href="mailto:gamurabrowser@gmail.com"
              className="hover:text-[#1d1d1f] hover:underline dark:hover:text-[#f5f5f7]"
            >
              gamurabrowser@gmail.com
            </a>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onBack}
              className="legal-no-print cursor-pointer hover:text-[#1d1d1f] hover:underline dark:hover:text-[#f5f5f7]"
            >
              Open Game
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
