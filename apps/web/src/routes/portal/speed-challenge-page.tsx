import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router';
import {
  Timer,
  Clock,
  Flame,
  Trophy,
  RotateCcw,
  ChevronLeft,
  ArrowLeft,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { PublicBackdrop } from '../../components/layout/root-layout';
import { PortalNav, PortalFooter } from '../../components/portal/portal-nav';
import { speedQuestions } from '../../data/content/competitions';
import { GRADE_OPTIONS, studentResultsClient } from '../../data/api-client/guestbook-client';
import {
  getStudentIdentity,
  normalizeStudentName,
  STUDENT_IDENTITY_UPDATED_EVENT,
} from '../../data/api-client/student-identity-client';
import { recordActivityCompletion } from '../../data/api-client/activity-rewards-client';
import { computeCompetitionPointsForAttempt } from '../../features/progress/spark-points';
import { ChampionsLeaderboard } from '../../components/portal/champions-leaderboard';
import { useStageScrollReset } from '../../lib/scroll-reset';

type GameState = 'lobby' | 'playing' | 'timesup';

function playSound(type: 'correct' | 'wrong' | 'combo' | 'gameover') {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    if (type === 'correct') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12); // A5
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } else if (type === 'combo') {
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.setValueAtTime(f, ctx.currentTime + i * 0.08);
        gain.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.2);
        osc.start(ctx.currentTime + i * 0.08);
        osc.stop(ctx.currentTime + i * 0.08 + 0.2);
      });
    } else if (type === 'wrong') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.2);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } else if (type === 'gameover') {
      [440, 392, 349.23, 329.63].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.setValueAtTime(f, ctx.currentTime + i * 0.15);
        gain.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.15);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.3);
        osc.start(ctx.currentTime + i * 0.15);
        osc.stop(ctx.currentTime + i * 0.15 + 0.3);
      });
    }
  } catch {
    // AudioContext blocked
  }
}

export default function SpeedChallengePage() {
  const [gameState, setGameState] = useState<GameState>('lobby');
  const [playerName, setPlayerName] = useState(() => getStudentIdentity()?.name ?? '');
  const [playerGrade, setPlayerGrade] = useState<string>(
    () => getStudentIdentity()?.grade ?? GRADE_OPTIONS[0] ?? 'الصف الأول متوسط',
  );
  const [timeLeft, setTimeLeft] = useState(60);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const feedbackTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasRecordedResultRef = useRef(false);

  useStageScrollReset(gameState);

  useEffect(() => {
    const syncIdentity = () => {
      const id = getStudentIdentity();
      if (id) {
        setPlayerName(id.name);
        setPlayerGrade(id.grade);
      }
    };
    window.addEventListener(STUDENT_IDENTITY_UPDATED_EVENT, syncIdentity);
    return () => {
      window.removeEventListener(STUDENT_IDENTITY_UPDATED_EVENT, syncIdentity);
      if (feedbackTimeoutRef.current) clearTimeout(feedbackTimeoutRef.current);
    };
  }, []);

  // Pick question by looping through pool
  const currentQ = speedQuestions[currentIndex % speedQuestions.length];

  // Start / Restart game
  function handleStart() {
    if (playerName.trim().length < 2) return;
    if (feedbackTimeoutRef.current) {
      clearTimeout(feedbackTimeoutRef.current);
      feedbackTimeoutRef.current = null;
    }
    hasRecordedResultRef.current = false;
    setGameState('playing');
    setTimeLeft(60);
    setCurrentIndex(0);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setCorrectCount(0);
    setWrongCount(0);
    setFeedback(null);
  }

  // Auto-record results on timesup
  useEffect(() => {
    if (gameState === 'timesup' && !hasRecordedResultRef.current) {
      hasRecordedResultRef.current = true;
      playSound('gameover');
      const totalAnswered = correctCount + wrongCount;
      let title = 'متسابقة رائعة';
      if (score >= 250) {
        title = 'أسطورة السرعة والذكاء';
      } else if (score >= 150) {
        title = 'المفكّرة الصاروخية';
      } else if (score >= 80) {
        title = 'بطلة متقدّمة';
      }
      const totalQuestions = Math.max(1, totalAnswered);
      const percentage = Math.round((correctCount / totalQuestions) * 100);
      const earnedPts = computeCompetitionPointsForAttempt({
        kind: 'speed',
        score: correctCount,
        total: totalQuestions,
        percentage,
      });
      const cleanName = playerName.trim();
      if (cleanName.length >= 2) {
        recordActivityCompletion({
          axis: 'competitions',
          activitySlug: 'speed',
          activityTitle: 'تحدي السرعة 60 ثانية',
          score: correctCount,
          total: totalQuestions,
          percentage,
          points: earnedPts,
          studentName: cleanName,
          studentGrade: playerGrade,
        });
      }
      const resolvedIdentity = getStudentIdentity();
      const matchedStudentKey =
        resolvedIdentity &&
        cleanName &&
        normalizeStudentName(resolvedIdentity.name) === normalizeStudentName(cleanName)
          ? resolvedIdentity.studentKey
          : undefined;
      void studentResultsClient.recordResult({
        studentName: cleanName || 'طالبة متميزة',
        studentKey: matchedStudentKey,
        category: 'speed',
        activityTitle: 'تحدي السرعة 60 ثانية',
        score: correctCount,
        totalQuestions,
        studentGrade: `${playerGrade} • ${title} (${score} نقطة)`,
        cefrLevel: correctCount >= 15 ? 'B2 - Advanced' : correctCount >= 8 ? 'B1 - Intermediate' : 'A2 - Elementary',
      });
    }
  }, [gameState, score, correctCount, wrongCount, playerName, playerGrade]);

  // Timer tick
  useEffect(() => {
    if (gameState !== 'playing') {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          setGameState('timesup');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameState]);

  // Answer option selection
  function handleAnswer(isCorrect: boolean) {
    if (gameState !== 'playing') return;

    if (isCorrect) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      if (nextStreak > maxStreak) setMaxStreak(nextStreak);
      setCorrectCount((prev) => prev + 1);

      // Score bonus based on streak
      const multiplier = nextStreak >= 5 ? 3 : nextStreak >= 3 ? 2 : 1;
      const pointsAdded = 10 * multiplier;
      setScore((prev) => prev + pointsAdded);

      setFeedback('correct');
      if (nextStreak === 3 || nextStreak === 5 || nextStreak === 10) {
        playSound('combo');
      } else {
        playSound('correct');
      }
    } else {
      setStreak(0);
      setWrongCount((prev) => prev + 1);
      setFeedback('wrong');
      playSound('wrong');
    }

    // Move to next question instantly
    feedbackTimeoutRef.current = setTimeout(() => {
      feedbackTimeoutRef.current = null;
      setFeedback(null);
      setCurrentIndex((prev) => prev + 1);
    }, 250);
  }

  // Title rank evaluation
  let rankTitle = 'متسابقة رائعة';
  let rankDesc = 'بداية موفّقة! كل تدريب إضافي سيزيد من سرعتكِ ودقّتكِ.';
  if (score >= 250) {
    rankTitle = 'أسطورة السرعة والذكاء';
    rankDesc = 'أداء استثنائي وخارق! سرعة بديهة ودقة عالية تضعكِ في قمة البطلات.';
  } else if (score >= 150) {
    rankTitle = 'المفكّرة الصاروخية';
    rankDesc = 'سرعة فائقة وتركيز مدهش! استطعتِ إحراز نقاط رائعة جداً.';
  } else if (score >= 80) {
    rankTitle = 'بطلة متقدّمة';
    rankDesc = 'سرعة جيدة وتركيز ممتاز! يمكنكِ كسر رقمكِ القياسي بمحاولة ثانية.';
  }

  // =========================================================================
  // FULL-SCREEN MOBILE FOCUS PLAYING MODE
  // No PortalNav, No PortalFooter, No Breadcrumb, Zero Scroll
  // =========================================================================
  if (gameState === 'playing' && currentQ) {
    return (
      <div
        className="fixed inset-0 z-50 flex h-dvh w-full flex-col justify-between overflow-hidden bg-slate-950 p-4 text-white select-none"
        dir="rtl"
      >
        {/* Top Header HUD Bar */}
        <header className="shrink-0 border-b border-slate-800 pb-3">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setGameState('lobby')}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white transition"
              title="خروج"
              aria-label="خروج"
            >
              <X className="h-5 w-5 shrink-0" />
            </button>

            {/* Score */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-bold text-slate-400">النقاط</span>
              <span className="text-lg sm:text-xl font-black text-amber-400 tabular-nums">{score}</span>
            </div>

            {/* Timer */}
            <div className="flex flex-col items-center">
              <div
                className={`flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-xl border-2 text-base sm:text-lg font-black tabular-nums transition-colors ${
                  timeLeft <= 10
                    ? 'border-rose-500 bg-rose-500/20 text-rose-400 animate-pulse'
                    : 'border-slate-700 bg-slate-800 text-white'
                }`}
              >
                {timeLeft}
              </div>
              <span className="mt-0.5 text-[9px] font-bold text-slate-400">ثانية</span>
            </div>

            {/* Streak */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-bold text-slate-400">التتابع</span>
              <span
                className={`text-lg sm:text-xl font-black tabular-nums transition-transform ${
                  streak >= 3 ? 'text-rose-400 scale-110' : 'text-slate-300'
                }`}
              >
                {streak > 0 ? `${streak} 🔥` : '0'}
              </span>
            </div>
          </div>

          {/* Time progress bar */}
          <div className="mx-auto mt-2.5 h-1.5 w-full max-w-2xl overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full transition-all duration-1000 ${
                timeLeft <= 10 ? 'bg-rose-500' : 'bg-gradient-to-r from-amber-400 to-rose-500'
              }`}
              style={{ width: `${(timeLeft / 60) * 100}%` }}
            />
          </div>
        </header>

        {/* Center Question Card */}
        <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-1 py-3">
          <div
            className={`rounded-2xl border p-4 sm:p-6 text-center transition-all ${
              feedback === 'correct'
                ? 'border-emerald-500 bg-emerald-950/60'
                : feedback === 'wrong'
                ? 'border-rose-500 bg-rose-950/60'
                : 'border-slate-800 bg-slate-900/90'
            }`}
          >
            <span className="text-xs font-bold text-slate-400">{currentQ.category}</span>
            <p className="mt-2 text-lg sm:text-2xl font-black leading-snug text-white select-text" dir="ltr">
              {currentQ.prompt}
            </p>
          </div>
        </main>

        {/* Bottom 4 Quick Options (2x2 grid under thumbs) */}
        <footer className="shrink-0 pb-2">
          <div className="mx-auto max-w-2xl grid grid-cols-2 gap-2.5" dir="ltr">
            {currentQ.options.map((opt, oIdx) => (
              <button
                key={oIdx}
                type="button"
                onClick={() => handleAnswer(opt.isCorrect)}
                className="rounded-xl sm:rounded-2xl border border-slate-700 bg-slate-800/90 p-3 sm:p-4 text-center text-sm sm:text-base font-black text-white shadow-xs transition hover:border-amber-400 hover:bg-slate-700 active:scale-95 min-h-[52px]"
              >
                {opt.text}
              </button>
            ))}
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-slate-50/50" dir="rtl">
      <PublicBackdrop />
      <PortalNav />

      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-16 sm:px-6 sm:pt-8">
        {/* Breadcrumb */}
        <nav aria-label="مسار التنقل" className="mb-5 flex items-center gap-1.5 text-xs font-bold text-slate-500">
          <Link to="/competitions" className="inline-flex min-h-8 items-center hover:text-violet-700 transition">
            المسابقات
          </Link>
          <ChevronLeft className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="font-black text-rose-700">تحدي السرعة 60 ثانية</span>
        </nav>

        {/* LOBBY STAGE */}
        {gameState === 'lobby' && (
          <div className="space-y-8 animate-page-enter">
            {/* Hero Header */}
            <section className="rounded-3xl border border-rose-200/70 bg-white/90 p-6 text-center shadow-xs backdrop-blur-xl sm:p-9">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 via-pink-600 to-amber-500 text-white shadow-lg shadow-rose-500/20 sm:h-18 sm:w-18 sm:rounded-3xl">
                <Timer className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-1 text-[11px] font-black text-rose-800">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                <span dir="ltr">60-SECOND SPEED CHALLENGE</span>
              </div>
              <h1 className="mt-2.5 text-2xl font-black leading-[1.35] text-slate-950 sm:text-4xl">
                تحدي السرعة 60 ثانية
              </h1>
              <p className="mx-auto mt-2.5 max-w-2xl text-xs font-semibold leading-relaxed text-slate-600 sm:text-base">
                لديكِ 60 ثانية للإجابة عن أكبر عدد ممكن من الأسئلة السريعة في القواعد والمفردات! كل إجابة صحيحة تمنحكِ نقاطاً، وكل 3 إجابات متتالية تضاعف رصيدكِ 🔥
              </p>
            </section>

            {/* Balanced 2-Column Lobby Surface */}
            <section className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
              {/* Student Registration & Start Card */}
              <div className="flex flex-col space-y-6 rounded-3xl border border-slate-200/90 bg-white/95 p-5 shadow-xs backdrop-blur-xl sm:p-7 lg:col-span-7">
                <div>
                  <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-200/70">
                      <Zap className="h-5 w-5 shrink-0" />
                    </span>
                    <div>
                      <h2 className="text-base font-black text-slate-950 sm:text-lg">
                        بيانات المتسابقة وبدء الجولة
                      </h2>
                      <p className="text-xs font-semibold text-slate-500">
                        أدخلي اسمكِ وصفّكِ الدراسي لتسجيل نتيجتكِ في لوحة الشرف وملفكِ.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="speed-player-name" className="mb-1.5 block text-xs font-bold text-slate-700">
                        اسم الطالبة <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="speed-player-name"
                        type="text"
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value)}
                        placeholder="اكتبي اسمكِ للبدء..."
                        className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-4 py-2.5 text-base font-bold text-slate-900 placeholder-slate-400 focus:border-rose-500 focus:outline-none focus:ring-4 focus:ring-rose-100 sm:text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="speed-player-grade" className="mb-1.5 block text-xs font-bold text-slate-700">
                        الصف الدراسي
                      </label>
                      <select
                        id="speed-player-grade"
                        value={playerGrade}
                        onChange={(e) => setPlayerGrade(e.target.value)}
                        className="min-h-12 w-full rounded-2xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-bold text-slate-800 focus:border-rose-500 focus:outline-none focus:ring-4 focus:ring-rose-100 cursor-pointer"
                      >
                        {GRADE_OPTIONS.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {playerName.trim().length >= 2 && !playerName.trim().includes(' ') && (
                    <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs font-bold text-amber-800 animate-page-enter">
                      💡 فضلاً اكتبي الاسم الثنائي أو الثلاثي لتوثيق نتيجتكِ بوضوح في لوحة الشرف
                    </p>
                  )}
                </div>

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={handleStart}
                    disabled={playerName.trim().length < 2}
                    className="flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 px-6 py-3.5 text-sm font-black text-white shadow-md shadow-rose-500/25 transition hover:brightness-110 active:scale-95 disabled:from-slate-200 disabled:to-slate-300 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
                  >
                    <span>انطلقي في التحدي الآن!</span>
                    <ArrowLeft className="h-4 w-4 shrink-0" />
                  </button>
                </div>
              </div>

              {/* Rules & Scoring Card */}
              <div className="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white/95 p-5 shadow-xs backdrop-blur-xl sm:p-7 lg:col-span-5">
                <div>
                  <h2 className="text-base font-black text-slate-950 sm:text-lg">
                    نظام النقاط وقواعد الجولة
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-slate-500">
                    سرعة البديهة مع الدقة ترفع رصيدكِ وتمنحكِ لقباً أعلى.
                  </p>
                  <div className="mt-4 space-y-2.5">
                    <div className="flex items-start gap-3 rounded-2xl border border-amber-100 bg-amber-50/55 p-3.5">
                      <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                      <div>
                        <h3 className="text-xs font-black text-slate-900 sm:text-sm">60 ثانية متواصلة</h3>
                        <p className="mt-0.5 text-xs font-medium text-slate-600">
                          أجيبي على أكبر عدد من الأسئلة قبل انتهاء العد التنازلي.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 rounded-2xl border border-rose-100 bg-rose-50/55 p-3.5">
                      <Flame className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                      <div>
                        <h3 className="text-xs font-black text-slate-900 sm:text-sm">مضاعفة التتابع</h3>
                        <p className="mt-0.5 text-xs font-medium text-slate-600">
                          3 إجابات صحيحة متتالية تضاعف النقاط ×2، و5 متتالية ×3!
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3 rounded-2xl border border-violet-100 bg-violet-50/55 p-3.5">
                      <Trophy className="mt-0.5 h-5 w-5 shrink-0 text-violet-600" />
                      <div>
                        <h3 className="text-xs font-black text-slate-900 sm:text-sm">نقاط ومراتب</h3>
                        <p className="mt-0.5 text-xs font-medium text-slate-600">
                          نافسي زميلاتكِ وتصدّري لوحة شرف أبطال السرعة.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <ChampionsLeaderboard
              category="speed"
              variant="light"
              showTabs={false}
              limit={10}
              title="لوحة شرف بطلات السرعة ⚡"
              subtitle="أسرع 10 طالبات في الإجابات الصحيحة خلال 60 ثانية"
              className="w-full"
            />
          </div>
        )}

        {/* TIME'S UP STAGE */}
        {gameState === 'timesup' && (
          <div className="space-y-8 animate-page-enter">
            <div className="mx-auto w-full max-w-3xl rounded-3xl border border-slate-200/90 bg-white/95 p-6 text-center shadow-xs backdrop-blur-xl sm:p-10">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-rose-500 to-purple-600 text-white shadow-lg shadow-amber-500/20 sm:h-20 sm:w-20 sm:rounded-3xl">
                <Trophy className="h-8 w-8 shrink-0 sm:h-10 sm:w-10" />
              </span>
              <span className="mt-4 inline-block text-xs font-black tracking-wider text-rose-600" dir="ltr">
                TIME IS UP!
              </span>
              <h1 className="mt-1 text-2xl font-black text-slate-950 sm:text-4xl">انتهت الـ 60 ثانية!</h1>

              <div className="my-5 rounded-2xl border border-amber-300 bg-amber-50/90 p-4 sm:p-5">
                <span className="text-xs font-bold text-amber-800">الرتبة المحققة للطالبة {playerName}:</span>
                <h2 className="mt-1 text-xl font-black text-amber-950 sm:text-2xl">{rankTitle}</h2>
                <p className="mt-1 text-xs font-semibold text-amber-800 sm:text-sm">{rankDesc}</p>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-amber-100 bg-amber-50/60 p-3.5">
                  <span className="text-[11px] font-bold text-amber-800">مجموع النقاط</span>
                  <div className="mt-1 text-xl font-black text-amber-700 tabular-nums sm:text-2xl">{score}</div>
                </div>
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-3.5">
                  <span className="text-[11px] font-bold text-emerald-800">إجابات صحيحة</span>
                  <div className="mt-1 text-xl font-black text-emerald-700 tabular-nums sm:text-2xl">{correctCount}</div>
                </div>
                <div className="rounded-2xl border border-rose-100 bg-rose-50/60 p-3.5">
                  <span className="text-[11px] font-bold text-rose-800">إجابات خاطئة</span>
                  <div className="mt-1 text-xl font-black text-rose-700 tabular-nums sm:text-2xl">{wrongCount}</div>
                </div>
                <div className="rounded-2xl border border-violet-100 bg-violet-50/60 p-3.5">
                  <span className="text-[11px] font-bold text-violet-800">أعلى تتابع</span>
                  <div className="mt-1 text-xl font-black text-violet-700 tabular-nums sm:text-2xl">{maxStreak} 🔥</div>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={handleStart}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-amber-500 px-7 py-3 text-xs font-black text-white shadow-md transition hover:brightness-110 active:scale-95 sm:w-auto sm:text-sm"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" />
                  <span>أعيدي التحدي</span>
                </button>
                <Link
                  to="/competitions"
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-3 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 sm:w-auto sm:text-sm"
                >
                  العودة للمسابقات
                </Link>
              </div>
            </div>

            <ChampionsLeaderboard
              category="speed"
              variant="light"
              showTabs={false}
              limit={10}
              title="لوحة شرف بطلات السرعة ⚡"
              subtitle="قارني رصيدكِ في لوحة الشرف"
              className="w-full"
            />
          </div>
        )}
      </main>

      <PortalFooter />
    </div>
  );
}
