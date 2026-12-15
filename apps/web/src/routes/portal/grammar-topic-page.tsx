import { useState } from 'react';
import { Link, useParams, Navigate } from 'react-router';
import {
  BookOpen,
  ZoomIn,
  Video,
  CheckCircle2,
  Clock3,
  ListChecks,
} from 'lucide-react';
import { ActivityQuizTracker } from '../../components/portal/activity-quiz-tracker';
import { LessonDiscussion } from '../../components/portal/lesson-discussion';
import { ImageLightbox } from '../../components/portal/image-lightbox';
import { PortalVideoPlayer } from '../../components/portal/portal-video-player';
import {
  ActivityPageShell,
  ActivitySectionHeading,
} from '../../components/portal/portal-section-primitives';
import { getMergedGrammarTopics } from '../../data/api-client/guestbook-client';
import { formatQuestionsCount } from '../../lib/arabic-format';

export default function GrammarTopicPage() {
  const { topicSlug } = useParams<{ topicSlug: string }>();
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const grammarTopics = getMergedGrammarTopics();
  const topicIndex = grammarTopics.findIndex((t) => t.slug === topicSlug);
  const topic = grammarTopics[topicIndex];

  if (!topic) return <Navigate to="/grammar" replace />;

  const nextTopic = grammarTopics[topicIndex + 1];

  return (
    <>
      <ActivityPageShell
        backTo="/grammar"
        backLabel="العودة لقائمة القواعد"
        positionLabel={`قاعدة #${topicIndex + 1} من ${grammarTopics.length}`}
        eyebrow="محور القواعد النحوية"
        titleAr={topic.titleAr}
        titleEn={topic.titleEn.toUpperCase()}
        description={topic.description}
        tone="violet"
        icon={BookOpen}
        metaChips={[
          ...(topic.questions.length > 0
            ? [{ label: `${formatQuestionsCount(topic.questions.length)} تفاعلية`, icon: ListChecks }]
            : []),
          ...(topic.videoUrl ? [{ label: 'يتضمن شرحاً مرئياً', icon: Video }] : []),
          { label: 'تعلّم ذاتي بالسرعة المناسبة', icon: Clock3 },
        ]}
        infoCardTitle="أهداف القاعدة"
        infoCardItems={[
          'فهم تركيب القاعدة واستخدامها في الجمل اليومية.',
          'تثبيت القاعدة عبر الأسئلة التفاعلية الفورية.',
          'إضافة استفساركِ لمعلمات المادة عند الحاجة.',
        ]}
        nextActivity={
          nextTopic
            ? { to: `/grammar/${nextTopic.slug}`, label: `القاعدة التالية: ${nextTopic.titleAr}` }
            : undefined
        }
      >
        {/* Main Grammar Card & Optional Video */}
        {(Boolean(topic.imageUrl) || Boolean(topic.videoUrl)) && (
          <section className="rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-xs backdrop-blur-xl sm:p-7">
            <ActivitySectionHeading
              icon={BookOpen}
              title="بطاقة القاعدة والشرح المرئي"
              description="تأمّلي بطاقة الشرح جيداً، ويمكنكِ تكبيرها للمعاينة الدقيقة قبل حل التمرين."
              tone="violet"
            />

            {Boolean(topic.imageUrl) && (
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-2 sm:p-4">
                <div className="relative overflow-hidden rounded-xl bg-white shadow-xs ring-1 ring-slate-900/5">
                  <img
                    src={topic.imageUrl}
                    alt={topic.titleEn}
                    className="mx-auto max-h-[550px] w-full cursor-zoom-in object-contain"
                    onClick={() => setLightboxOpen(true)}
                  />
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-xl bg-slate-950/80 px-3 py-1.5 text-xs font-bold text-white shadow-lg backdrop-blur-md transition cursor-pointer hover:bg-slate-950 active:scale-95"
                  >
                    <ZoomIn className="h-3.5 w-3.5 shrink-0" />
                    <span>تكبير البطاقة</span>
                  </button>
                </div>
              </div>
            )}

            {topic.videoUrl && (
              <div className={topic.imageUrl ? 'mt-8 border-t border-slate-100 pt-6' : ''}>
                <div className="mb-3 flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
                    <Video className="h-4 w-4 shrink-0" />
                  </div>
                  <h3 className="text-base font-black text-slate-900">شرح مرئي إثرائي</h3>
                </div>
                <PortalVideoPlayer
                  src={topic.videoUrl}
                  poster={topic.posterUrl}
                  title={topic.titleEn}
                />
              </div>
            )}
          </section>
        )}

        {/* Interactive Quiz */}
        {topic.questions.length > 0 && (
          <section>
            <ActivitySectionHeading
              icon={CheckCircle2}
              title="اختبري فهمكِ للقاعدة"
              description="أجيبي على الأسئلة التفاعلية لتثبيت معلوماتكِ وحفظ نقاطكِ فوراً."
              badge={formatQuestionsCount(topic.questions.length)}
              tone="violet"
            />
            <ActivityQuizTracker
              key={topic.slug}
              activitySlug={topic.slug}
              activityTitle={topic.titleAr}
              axis="grammar"
              questions={topic.questions}
            />
          </section>
        )}

        {/* Lesson Q&A Discussion */}
        <LessonDiscussion topicSlug={topic.slug} topicTitle={topic.titleAr} />

        {/* Quick Back Link */}
        <div className="flex justify-start">
          <Link
            to="/grammar"
            className="text-xs font-black text-violet-700 transition hover:text-violet-900"
          >
            استعراض جميع بطاقات القواعد ←
          </Link>
        </div>
      </ActivityPageShell>

      {topic.imageUrl && (
        <ImageLightbox
          src={topic.imageUrl}
          alt={topic.titleEn}
          isOpen={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </>
  );
}
