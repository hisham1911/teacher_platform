import { Link } from 'react-router';
import {
  Sparkles,
  ArrowLeft,
  Trophy,
  PenLine,
  BookOpen,
  UserRound,
  Compass,
  MessageSquareHeart,
} from 'lucide-react';
import { PublicBackdrop } from '../../components/layout/root-layout';
import { PortalNav, PortalFooter, SaudiEmblemIcon } from '../../components/portal/portal-nav';
import { EnglishSparkLogo } from '../../components/portal/english-spark-logo';
import { TeacherPinnedMessageCard } from '../../components/portal/teacher-pinned-message-card';
import { HomeContinuityStrip } from '../../components/portal/home-continuity-strip';
import { StudentIdentityPanel } from '../../components/portal/student-identity-panel';
import { AchievementMap } from '../../components/portal/achievement-map';
import { LessonHeroesBoard } from '../../components/portal/lesson-heroes-board';
import { PortalSectionHeader } from '../../components/portal/portal-section-primitives';
import { portalSections } from '../../data/content/portal-sections';
import { SectionIcon, getSectionTheme } from '../../components/portal/portal-icons';
import { useStudentProgressSummary } from '../../features/progress/use-student-progress';
import {
  getMergedGrammarTopics,
  getMergedReadingPassages,
  getMergedListeningActivities,
  getMergedWritingPrompts,
} from '../../data/api-client/guestbook-client';
import { portalCompetitions } from '../../data/content/competitions';
import {
  formatCompetitionTracksCount,
  formatGrammarCardsCount,
  formatListeningActivitiesCount,
  formatQuestionsCount,
  formatReadingTextsCount,
  formatWritingExercisesCount,
} from '../../lib/arabic-format';

const sectionSubtitles: Record<string, string> = {
  grammar: 'بطاقات شرح وتمارين',
  reading: 'نصوص وفهم واستيعاب',
  listening: 'محادثات ومقاطع صوتية',
  writing: 'صياغة وتصحيح وتعبير',
  speaking: 'مخارج الحروف والنطق',
  competitions: 'تحديات ولوحة شرف حيّة',
};

export default function PortalHomePage() {
  const summary = useStudentProgressSummary();
  const grammarCount = getMergedGrammarTopics().length;
  const readingCount = getMergedReadingPassages().length;
  const listeningCount = getMergedListeningActivities().length;
  const writingCount = getMergedWritingPrompts().length;

  const sectionBadges: Record<string, string> = {
    grammar: `${formatGrammarCardsCount(grammarCount)} تفاعلية`,
    reading: `${formatReadingTextsCount(readingCount)} وتمارين`,
    listening: `${formatListeningActivitiesCount(listeningCount)} صوتية`,
    writing: `${formatWritingExercisesCount(writingCount)} كتابة`,
    speaking: 'معمل النطق والصوتيات',
    competitions: `${formatCompetitionTracksCount(portalCompetitions.length)} كبرى`,
    guestbook: 'كلمات الفخر والزوار',
  };

  const gatewaySections = portalSections.filter((section) => section.id !== 'guestbook');

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-slate-50/50" dir="rtl">
      <PublicBackdrop />
      <PortalNav />

      <main className="relative z-10 flex-1">
        {/* شريط رسالة المعلمة المثبتة */}
        <TeacherPinnedMessageCard />

        {/* 1. لوحة البداية */}
        <section className="animate-page-enter mx-auto max-w-5xl px-4 pt-7 pb-10 text-center sm:pt-12 sm:pb-14">
          <div className="mb-5 flex justify-center">
            <EnglishSparkLogo
              variant="full"
              subtitle="إدارة تعليم جازان • متوسطة وثانوية الجرادية — إشراف معلمات اللغة الإنجليزية"
              showSubtitle={true}
              className="drop-shadow-xs"
            />
          </div>

          <div className="mb-5 flex flex-col items-center justify-center gap-2">
            <div className="inline-flex flex-col items-center gap-2 rounded-2xl border border-amber-200/90 bg-gradient-to-r from-amber-50/95 via-white/95 to-sky-50/95 px-5 py-2.5 shadow-xs ring-1 ring-amber-400/20 backdrop-blur-xs sm:flex-row sm:gap-3">
              <span className="flex items-center gap-1.5 text-xs font-black text-amber-950 sm:text-sm">
                <Sparkles className="h-4 w-4 shrink-0 text-amber-600" />
                <span>لكل صوت حكاية، ولكل حلم بداية</span>
              </span>
              <span className="hidden font-bold text-amber-300 sm:inline" aria-hidden="true">
                ✦
              </span>
              <span className="font-sans text-[11px] font-bold tracking-wide text-sky-900 sm:text-xs" dir="ltr">
                Every Voice Has a Story. Every Dream Has a Beginning.
              </span>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-200/80 bg-violet-50/85 px-3.5 py-1 text-[11px] font-black text-violet-800">
              <span className="h-1.5 w-1.5 rounded-full bg-violet-600" />
              <span>إنتاج معرفي • وزارة التعليم</span>
            </span>
          </div>

          <h1 className="text-balance text-3xl font-black leading-[1.32] tracking-tight text-slate-950 sm:text-5xl sm:leading-[1.28] lg:text-6xl">
            تعلّمي الإنجليزية
            <span className="mt-1.5 block bg-gradient-to-r from-violet-700 via-purple-600 to-indigo-700 bg-clip-text pt-0.5 pb-2 leading-[1.4] text-transparent sm:mt-2">
              بطريقة مبسطة وممتعة ✦
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-pretty text-sm font-semibold leading-7 text-slate-600 sm:text-base sm:leading-8">
            قواعد مبسطة، قراءة حرة، استماع ومحادثة، كتابة بنماذج إجابة، ومنافسات تفاعلية —
            دليلكِ الشامل لإتقان اللغة الإنجليزية خطوة بخطوة.
          </p>

          <div className="mx-auto mt-7 flex max-w-md flex-col items-stretch justify-center gap-2.5 sm:max-w-none sm:flex-row sm:items-center">
            <Link
              to="/grammar"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-violet-700 px-7 text-sm font-black text-white shadow-md shadow-violet-700/20 transition-all hover:-translate-y-0.5 hover:bg-violet-800 active:translate-y-0"
            >
              <BookOpen className="h-4 w-4 shrink-0" />
              <span>ابدئي بالقواعد والتمارين</span>
              <ArrowLeft className="h-4 w-4 shrink-0" />
            </Link>
            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:gap-2.5">
              <Link
                to="/competitions"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-amber-50/90 px-5 text-sm font-black text-amber-900 shadow-xs transition-all hover:-translate-y-0.5 hover:bg-amber-100 active:translate-y-0"
              >
                <Trophy className="h-4 w-4 shrink-0 text-amber-600" />
                <span>قسم المسابقات</span>
              </Link>
              <Link
                to="/writing"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50/90 px-5 text-sm font-black text-emerald-900 shadow-xs transition-all hover:-translate-y-0.5 hover:bg-emerald-100 active:translate-y-0"
              >
                <PenLine className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>قسم الكتابة</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 2. شريط المتابعة اليومية والستريك ومهمة اليوم */}
        <HomeContinuityStrip />

        {/* 3. بوابة المسارات والأقسام (6 بطاقات متناظرة شاملة بوابة المسابقات) */}
        <section
          id="curriculum"
          className="animate-page-enter mx-auto max-w-6xl scroll-mt-24 px-4 pb-10"
        >
          <PortalSectionHeader
            eyebrow="أقسام البوابة"
            title="اختاري مساركِ للتعلّم والمنافسة"
            subtitle="خمس مهارات لغوية أساسية وبوابة مسابقات مستقلة بنقاط فورية وأوسمة إنجاز."
            icon={Compass}
            tone="violet"
            action={
              <span className="text-[11px] font-bold text-slate-400">
                محتوى معتمد من معلمات اللغة الإنجليزية
              </span>
            }
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {gatewaySections.map((section) => {
              const theme = getSectionTheme(section.id);
              const badgeLabel =
                sectionBadges[section.id] ||
                (section.count ? `${section.count} أنشطة` : 'ابدئي الآن');
              const isCompetitions = section.id === 'competitions';

              return (
                <Link
                  key={section.id}
                  to={section.path}
                  data-gateway-card={section.id}
                  className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border ${theme.border} ${theme.surface} p-5 shadow-xs ring-1 ring-slate-900/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${theme.shadow} ${theme.ring} sm:p-6`}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
                  />

                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${theme.gradient} text-white shadow-md shadow-slate-900/10 transition-transform duration-300 group-hover:scale-105`}
                      >
                        <SectionIcon id={section.id} className="h-6 w-6 shrink-0" />
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border ${theme.border} ${theme.bgSoft} px-2.5 py-1 text-[10px] font-black ${theme.text}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${theme.dot}`} />
                        <span>{badgeLabel}</span>
                      </span>
                    </div>

                    <div className="mt-4 flex items-baseline justify-between gap-2">
                      <h3 className="text-lg font-black text-slate-950 transition-colors group-hover:text-violet-950">
                        {section.titleAr}
                      </h3>
                      <span className="text-[11px] font-bold text-slate-400" dir="ltr">
                        {section.titleEn}
                      </span>
                    </div>

                    <p className={`mt-0.5 text-[11px] font-bold ${theme.text}`}>
                      {sectionSubtitles[section.id] ?? 'مسار تفاعلي'}
                    </p>

                    <p className="mt-2 text-xs font-semibold leading-6 text-slate-600">
                      {section.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-3.5">
                    <span className={`text-[11px] font-black ${theme.text}`}>
                      {isCompetitions ? 'ادخلي بوابة المسابقات' : 'ابدئي المسار'}
                    </span>
                    <ArrowLeft className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:-translate-x-1 group-hover:text-slate-700" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 4. ملف الطالبة وخريطة الإنجاز */}
        <section className="animate-page-enter mx-auto max-w-6xl px-4 pb-10">
          <PortalSectionHeader
            eyebrow="ملفكِ وخريطة إنجازكِ"
            title="احفظي إنجازكِ... وتابعي تقدّمكِ في كل مهارة"
            subtitle="أنشئي ملفكِ مرة واحدة ليبقى رصيدكِ وأوسمتكِ معكِ على كل جهاز، وشاهدي محطات رحلتكِ."
            tone="amber"
            action={
              <Link
                to="/profile"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2 text-xs font-black text-violet-900 shadow-xs transition hover:bg-violet-100"
              >
                <UserRound className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {summary.identity ? 'افتحي ملفكِ الكامل' : 'صفحة الملف الشخصي'}
                </span>
              </Link>
            }
          />

          <StudentIdentityPanel showProfileLink className="mb-4" />
          <AchievementMap />
          <div className="mt-4">
            <LessonHeroesBoard />
          </div>
        </section>

        {/* 5. بوابة التنافس والتحديات (عرض داكن مميّز) */}
        <section data-home-section="competitions" className="animate-page-enter mx-auto max-w-6xl px-4 pb-10">
          <div className="relative overflow-hidden rounded-3xl border border-violet-900/20 bg-gradient-to-br from-[#1B1145] via-[#2B1768] to-slate-950 p-6 text-white shadow-xl sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-violet-400/15 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -right-16 h-56 w-56 rounded-full bg-amber-400/10 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/60 to-transparent"
            />

            <div className="relative z-10">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-[10px] font-black text-amber-200">
                    <Trophy className="h-3.5 w-3.5 shrink-0" />
                    <span>بوابة المنافسة</span>
                  </span>
                  <h2 className="mt-2 text-2xl font-black sm:text-3xl">
                    تحديات حيّة ولوحة شرف لمتصدرات English Spark
                  </h2>
                  <p className="mt-2 max-w-2xl text-xs font-semibold leading-6 text-violet-100/80 sm:text-sm">
                    تسلّقي سلم تحدي Spark، قيّمي مستواكِ التشخيصي مع شهادة فورية، أو اختبري سرعتكِ في
                    60 ثانية وتابعي ترتيبكِ بين زميلاتكِ.
                  </p>
                </div>

                <Link
                  to="/competitions"
                  className="inline-flex min-h-11 w-fit shrink-0 items-center justify-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 text-xs font-black text-slate-950 shadow-md transition hover:bg-amber-300 active:scale-[0.98] sm:text-sm"
                >
                  <span>اكتشفي كل المسابقات</span>
                  <ArrowLeft className="h-4 w-4 shrink-0" />
                </Link>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-3">
                {portalCompetitions.map((competition) => (
                  <Link
                    key={competition.id}
                    to={competition.path}
                    className="group flex flex-col justify-between rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-amber-300/40 hover:bg-white/[0.11]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="whitespace-nowrap rounded-full border border-amber-300/25 bg-amber-300/10 px-2.5 py-0.5 text-[9px] font-black text-amber-200">
                          {competition.badge}
                        </span>
                        <span className="shrink-0 whitespace-nowrap text-[10px] font-bold tabular-nums text-white/65">
                          {competition.questionCountLabel ?? formatQuestionsCount(competition.questionCount)}
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-base font-black text-white sm:text-lg">
                        {competition.titleAr}
                      </h3>
                      <p className="mt-1 text-[11px] font-semibold leading-5 text-violet-100/75">
                        {competition.subtitle}
                      </p>
                    </div>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-black text-amber-200">
                      <span>ابدئي الآن</span>
                      <ArrowLeft className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:-translate-x-1" />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 6. مبادرة في القلب وطن وقيادة */}
        <section data-home-section="national-journey" className="animate-page-enter mx-auto max-w-6xl px-4 pb-10">
          <Link
            className="group relative flex flex-col items-center justify-between gap-5 overflow-hidden rounded-3xl border border-emerald-200/90 bg-gradient-to-br from-white via-emerald-50/40 to-amber-50/45 p-6 text-center shadow-xs ring-1 ring-emerald-900/5 backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 hover:border-emerald-400 hover:shadow-xl hover:shadow-emerald-900/10 sm:p-8 lg:flex-row lg:text-right"
            to="/national-journey"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/95 to-transparent"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-gradient-to-br from-emerald-400/20 via-teal-400/10 to-transparent blur-2xl opacity-75 transition-opacity group-hover:opacity-100"
            />

            <div className="relative z-10 flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-right sm:gap-5">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-700/20 transition-transform group-hover:scale-105">
                <SaudiEmblemIcon className="h-9 w-9 text-white" />
              </div>
              <div>
                <div className="inline-flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <span className="rounded-full border border-emerald-200 bg-emerald-100/80 px-3 py-0.5 text-[11px] font-black text-emerald-900">
                    مبادرة وطنية تفاعلية
                  </span>
                  <span className="text-xs font-black tracking-wider text-amber-700" dir="ltr">
                    JOURNEY OF GLORY · رحلة المجد
                  </span>
                </div>
                <h2 className="mt-1.5 text-xl font-black text-slate-950 transition-colors group-hover:text-emerald-950 sm:text-2xl">
                  مبادرة «في القلب وطن وقيادة»
                </h2>
                <p className="mt-1 max-w-2xl text-xs font-semibold leading-6 text-slate-600 sm:text-sm">
                  رحلة تفاعلية من 5 محطات في تاريخ المملكة ومدنها وطبيعتها وتراثها، تختتمينها
                  بكتابة رسالتكِ في جدار «أصوات تحب الوطن» والحصول على شهادة{' '}
                  <strong className="inline-block whitespace-nowrap text-emerald-800">
                    «سفيرة الوطن | Saudi Homeland Ambassador»
                  </strong>
                  .
                </p>
              </div>
            </div>

            <div className="relative z-10 flex w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 px-6 py-3.5 text-xs font-black text-white shadow-md shadow-emerald-700/20 transition group-hover:brightness-110 sm:w-auto sm:text-sm">
              <span>ابدئي رحلة المجد</span>
              <ArrowLeft className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-x-1" />
            </div>
          </Link>
        </section>

        {/* 7. سجل الزوار */}
        <section data-home-section="guestbook" className="animate-page-enter mx-auto max-w-6xl px-4 pb-16">
          <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-rose-200/80 bg-gradient-to-l from-rose-50/70 via-white to-amber-50/50 p-6 shadow-xs sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-600 to-fuchsia-700 text-white shadow-md shadow-rose-900/15">
                <MessageSquareHeart className="h-7 w-7 shrink-0" />
              </span>
              <div>
                <span className="text-[10px] font-black text-rose-700">سجل الزوار</span>
                <h2 className="mt-0.5 text-xl font-black text-slate-950">
                  شاركي كلمتكِ في بوابة English Spark
                </h2>
                <p className="mt-1 max-w-2xl text-xs font-semibold leading-6 text-slate-600">
                  رسالتكِ وتجربتكِ في المنصة تهمّنا، وتترك أثراً جميلاً في سجل زوار المدرسة.
                </p>
              </div>
            </div>

            <Link
              to="/guestbook"
              className="inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-rose-600 px-5 py-3 text-xs font-black text-white shadow-md transition hover:bg-rose-700 active:scale-[0.98] sm:w-auto sm:text-sm"
            >
              <span>الدخول إلى سجل الزوار</span>
              <ArrowLeft className="h-4 w-4 shrink-0" />
            </Link>
          </div>
        </section>
      </main>

      <PortalFooter />
    </div>
  );
}
