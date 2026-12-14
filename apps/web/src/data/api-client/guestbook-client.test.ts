import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  validateCommentContent,
  guestbookClient,
  isTeacherLoggedIn,
  loginTeacher,
  logoutTeacher,
  getTeacherSession,
  studentResultsClient,
  normalizeStudentKey,
  deduplicateStudentResults,
  customLessonsClient,
  getMergedGrammarTopics,
  uploadMediaToSupabase,
} from './guestbook-client';

describe('Guestbook Client & Validation', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('validateCommentContent', () => {
    it('accepts thoughtful, educational comments', () => {
      const result = validateCommentContent('مبادرة رائعة ومفيدة جداً للمعلمات شكراً لكم');
      expect(result.isValid).toBe(true);
    });

    it('rejects comments that are too short', () => {
      const result = validateCommentContent('أه');
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('قصير');
    });

    it('rejects comments containing external links', () => {
      const result = validateCommentContent('زوروا موقعنا https://example.com لمزيد من التفاصيل');
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('الروابط');
    });

    it('rejects comments containing phone numbers', () => {
      const result = validateCommentContent('تواصلوا معي على 0501234567');
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('الهواتف');
    });
  });

  describe('guestbookClient CRUD operations with Local Fallback', () => {
    it('returns an empty list when initialized cleanly with no fake seed data', async () => {
      const entries = await guestbookClient.getEntries();
      expect(entries).toEqual([]);
    });

    it('adds a new entry and increments count', async () => {
      const created = await guestbookClient.addEntry({
        name: 'طالبة مجتهدة',
        role: 'طالبة — الصف الأول متوسط',
        message: 'أحببت التمارين كثيراً والمسابقات التفاعلية',
      });

      expect(created.id).toBeTruthy();
      expect(created.name).toBe('طالبة مجتهدة');

      const all = await guestbookClient.getEntries();
      expect(all.some((e) => e.name === 'طالبة مجتهدة')).toBe(true);
    });

    it('increments likes on entry', async () => {
      const created = await guestbookClient.addEntry({
        name: 'سارة خالد',
        role: 'طالبة',
        message: 'مبادرة تعليمية جميلة ومفيدة',
      });
      const initialLikes = created.likes;

      const updatedLikes = await guestbookClient.likeEntry(created.id, initialLikes);
      expect(updatedLikes).toBe(initialLikes + 1);
    });

    it('rejects deletion with wrong teacher passcode and deletes with valid passcode', async () => {
      const created = await guestbookClient.addEntry({
        name: 'تجربة حذف',
        role: 'زائر',
        message: 'رسالة للتجربة سيتم حذفها',
      });

      const failed = await guestbookClient.deleteEntry(created.id, 'wrong_pass');
      expect(failed).toBe(false);

      const success = await guestbookClient.deleteEntry(created.id, 'maryam2026');
      expect(success).toBe(true);

      const all = await guestbookClient.getEntries();
      expect(all.some((e) => e.id === created.id)).toBe(false);
    });

    it('isolates entries by topicSlug without leaking general entries', async () => {
      await guestbookClient.addEntry({
        name: 'شهد عبدالله',
        role: 'طالبة',
        message: 'متى نستخدم does في المضارع البسيط؟',
        topicSlug: 'present-simple',
      });
      await guestbookClient.addEntry({
        name: 'ريناد محمد',
        role: 'طالبة',
        message: 'تعليق عام في سجل الزوار',
      });

      const psEntries = await guestbookClient.getEntries('present-simple');
      expect(psEntries).toHaveLength(1);
      expect(psEntries[0]?.name).toBe('شهد عبدالله');

      const generalEntries = await guestbookClient.getEntries();
      expect(generalEntries.some((e) => e.topicSlug === 'present-simple')).toBe(false);
    });

    it('allows teacher to reply with valid passcode and rejects with invalid passcode', async () => {
      const topic = 'relative-clauses';
      const question = await guestbookClient.addEntry({
        name: 'طالبة تسأل',
        role: 'طالبة',
        message: 'متى نستخدم whose؟',
        topicSlug: topic,
      });

      const failedReply = await guestbookClient.addTeacherReply(
        question.id,
        'إجابة غير مصرحة',
        'wrong-pass',
        topic
      );
      expect(failedReply).toBe(false);

      const successReply = await guestbookClient.addTeacherReply(
        question.id,
        'نستخدم whose للملكية (Possession)',
        'maryam2026',
        topic
      );
      expect(successReply).toBe(true);

      const topicEntries = await guestbookClient.getEntries(topic);
      const updated = topicEntries.find((e) => e.id === question.id);
      expect(updated?.teacherReply).toBe('نستخدم whose للملكية (Possession)');
      expect(updated?.repliedAt).toBeDefined();
    });

    it('toggles likes properly and prevents infinite liking', async () => {
      const created = await guestbookClient.addEntry({
        name: 'ليان أحمد',
        role: 'طالبة',
        message: 'شكراً على الشرح المميز',
      });
      const initialLikes = created.likes;

      // 1. First like
      const res1 = await guestbookClient.toggleLike(created.id, initialLikes);
      expect(res1.isLiked).toBe(true);
      expect(res1.newLikes).toBe(initialLikes + 1);

      // 2. Second click toggles off (un-likes) and does NOT increment infinitely
      const res2 = await guestbookClient.toggleLike(created.id, res1.newLikes);
      expect(res2.isLiked).toBe(false);
      expect(res2.newLikes).toBe(initialLikes);
    });

    it('authenticates Teacher with fixed credentials', () => {
      expect(guestbookClient).toBeDefined();
      expect(isTeacherLoggedIn()).toBe(false);

      // Invalid login
      const fail = loginTeacher('wrong', 'wrong');
      expect(fail).toBe(false);
      expect(isTeacherLoggedIn()).toBe(false);

      // Valid login
      const success = loginTeacher('maryam', 'maryam2026');
      expect(success).toBe(true);
      expect(isTeacherLoggedIn()).toBe(true);

      const session = getTeacherSession();
      expect(session?.name).toBe('معلمات اللغة الإنجليزية');

      // Logout
      logoutTeacher();
      expect(isTeacherLoggedIn()).toBe(false);
    });

    it('aggregates all entries across platform for the teacher dashboard', async () => {
      await guestbookClient.addEntry({
        name: 'زائر عام',
        role: 'ولي أمر',
        message: 'رسالة عامة في سجل الزوار',
      });
      await guestbookClient.addEntry({
        name: 'طالبة درس',
        role: 'طالبة',
        message: 'سؤال حول المضارع البسيط',
        topicSlug: 'present-simple',
      });

      const all = await guestbookClient.getAllEntriesAcrossPlatform();
      expect(all.length).toBe(2);
      // Contains both guestbook (null topicSlug) and lesson topics
      expect(all.some((e) => !e.topicSlug)).toBe(true);
      expect(all.some((e) => e.topicSlug === 'present-simple')).toBe(true);
    });
  });

  describe('studentResultsClient', () => {
    it('returns an empty list when clean with no fake seed results', async () => {
      const results = await studentResultsClient.getAllResults();
      expect(results).toEqual([]);
    });

    it('treats empty cloud results as authoritative and clears stale local cache', async () => {
      await studentResultsClient.recordResult({
        studentName: 'سجل محلي قديم',
        category: 'placement',
        activityTitle: 'اختبار قديم',
        score: 7,
        totalQuestions: 10,
      });
      expect(localStorage.getItem('english_spark_student_results_v1')).toBeTruthy();

      vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
      vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-key');
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue(new Response('[]', { status: 200 })),
      );

      const results = await studentResultsClient.getAllResults();
      expect(results).toEqual([]);
      expect(localStorage.getItem('english_spark_student_results_v1')).toBe('[]');
    });

    it('records a new quiz result and retrieves it', async () => {
      const recorded = await studentResultsClient.recordResult({
        studentName: 'نورة إبراهيم',
        studentGrade: 'الصف الثاني متوسط',
        category: 'placement',
        activityTitle: 'التشخيص اللغوي',
        score: 18,
        totalQuestions: 20,
      });

      expect(recorded.id).toBeTruthy();
      expect(recorded.percentage).toBe(90);
      expect(recorded.studentName).toBe('نورة إبراهيم');

      const all = await studentResultsClient.getAllResults();
      expect(all.some((r) => r.studentName === 'نورة إبراهيم')).toBe(true);
    });

    it('deletes result when teacher is logged in', async () => {
      const recorded = await studentResultsClient.recordResult({
        studentName: 'طالبة للاختبار',
        category: 'grammar',
        activityTitle: 'اختبار تجريبي',
        score: 5,
        totalQuestions: 5,
      });

      // Cannot delete without login
      const fail = await studentResultsClient.deleteResult(recorded.id);
      expect(fail).toBe(false);

      // Login
      loginTeacher('maryam', 'maryam2026');
      const ok = await studentResultsClient.deleteResult(recorded.id);
      expect(ok).toBe(true);

      const all = await studentResultsClient.getAllResults();
      expect(all.some((r) => r.id === recorded.id)).toBe(false);
      logoutTeacher();
    });

    it('normalizes student keys accurately', () => {
      const key1 = normalizeStudentKey('  سارة أحمد  ', 'million');
      const key2 = normalizeStudentKey('ساره احمد', 'MILLION');
      expect(key1).toBe('million::ساره احمد');
      expect(key1).toBe(key2);
    });

    it('deduplicates multiple attempts retaining highest score and counting attempts', async () => {
      // First attempt: score 5
      await studentResultsClient.recordResult({
        studentName: 'ريما فهد',
        category: 'speed',
        activityTitle: 'تحدي السرعة',
        score: 5,
        totalQuestions: 10,
      });

      // Second attempt: score 9 (higher score)
      await studentResultsClient.recordResult({
        studentName: 'ريما فهد',
        category: 'speed',
        activityTitle: 'تحدي السرعة',
        score: 9,
        totalQuestions: 10,
      });

      // Third attempt: score 3 (lower score)
      await studentResultsClient.recordResult({
        studentName: 'ريما فهد',
        category: 'speed',
        activityTitle: 'تحدي السرعة',
        score: 3,
        totalQuestions: 10,
      });

      const all = await studentResultsClient.getAllResults({ deduplicate: true });
      const rimaEntries = all.filter((r) => r.studentName === 'ريما فهد' && r.category === 'speed');

      expect(rimaEntries.length).toBe(1);
      expect(rimaEntries[0]!.score).toBe(9);
      expect(rimaEntries[0]!.attemptsCount).toBe(3);

      // Verify deduplicateStudentResults directly
      const rawDedup = deduplicateStudentResults(all);
      expect(rawDedup.length).toBe(all.length);
    });

    it('deduplicates by studentKey across renames, merges sole legacy attempts, and keeps same-named different keys separate', () => {
      const merged = deduplicateStudentResults([
        {
          id: 'r1',
          studentName: 'سارة علي',
          studentKey: 'ESP-1111-AAAA',
          studentGrade: 'الصف الأول متوسط',
          category: 'million',
          activityTitle: 'تحدي المليون Spark',
          score: 8,
          totalQuestions: 15,
          percentage: 53,
          createdAt: '2026-12-10T10:00:00.000Z',
        },
        {
          id: 'r2',
          studentName: 'سارة علي الحربي',
          studentKey: 'ESP-1111-AAAA',
          studentGrade: 'الصف الأول متوسط',
          category: 'million',
          activityTitle: 'تحدي المليون Spark',
          score: 14,
          totalQuestions: 15,
          percentage: 93,
          createdAt: '2026-12-11T10:00:00.000Z',
        },
        {
          id: 'r3',
          studentName: 'سارة علي الحربي',
          studentGrade: 'الصف الأول متوسط',
          category: 'million',
          activityTitle: 'تحدي المليون Spark',
          score: 5,
          totalQuestions: 15,
          percentage: 33,
          createdAt: '2026-12-09T10:00:00.000Z',
        },
        {
          id: 'r4',
          studentName: 'نورة سعد',
          studentKey: 'ESP-2222-BBBB',
          studentGrade: 'الصف الثاني متوسط',
          category: 'speed',
          activityTitle: 'تحدي السرعة Spark',
          score: 12,
          totalQuestions: 15,
          percentage: 80,
          createdAt: '2026-12-10T10:00:00.000Z',
        },
        {
          id: 'r5',
          studentName: 'نورة سعد',
          studentKey: 'ESP-3333-CCCC',
          studentGrade: 'الصف الثالث متوسط',
          category: 'speed',
          activityTitle: 'تحدي السرعة Spark',
          score: 9,
          totalQuestions: 15,
          percentage: 60,
          createdAt: '2026-12-10T11:00:00.000Z',
        },
      ]);

      const millionEntries = merged.filter((r) => r.category === 'million');
      expect(millionEntries).toHaveLength(1);
      expect(millionEntries[0]!.score).toBe(14);
      expect(millionEntries[0]!.studentName).toBe('سارة علي الحربي');
      expect(millionEntries[0]!.studentKey).toBe('ESP-1111-AAAA');
      expect(millionEntries[0]!.attemptsCount).toBe(3);

      const speedEntries = merged.filter((r) => r.category === 'speed');
      expect(speedEntries).toHaveLength(2);
      expect(speedEntries.map((entry) => entry.studentKey).sort()).toEqual([
        'ESP-2222-BBBB',
        'ESP-3333-CCCC',
      ]);
    });

    it('returns leaderboard sorted descending by score', async () => {
      await studentResultsClient.recordResult({
        studentName: 'طالبة أولى',
        category: 'speed',
        activityTitle: 'تحدي السرعة Spark',
        score: 14,
        totalQuestions: 20,
      });
      await studentResultsClient.recordResult({
        studentName: 'طالبة ثانية',
        category: 'speed',
        activityTitle: 'تحدي السرعة Spark',
        score: 19,
        totalQuestions: 20,
      });

      const leaderboard = await studentResultsClient.getLeaderboardByCategory('speed');
      expect(leaderboard).toHaveLength(2);
      expect(leaderboard[0]!.studentName).toBe('طالبة ثانية');
      for (let i = 0; i < leaderboard.length - 1; i++) {
        expect(leaderboard[i]!.score).toBeGreaterThanOrEqual(leaderboard[i + 1]!.score);
      }
    });
  });

  describe('customLessonsClient & getMergedGrammarTopics', () => {
    it('merges custom lesson into grammar topics', async () => {
      const initial = getMergedGrammarTopics();
      expect(initial.length).toBeGreaterThanOrEqual(9);

      await customLessonsClient.saveLesson({
        id: 'new-grammar-rule',
        section: 'grammar',
        slug: 'new-grammar-rule',
        titleAr: 'قاعدة تجريبية مضافة',
        titleEn: 'Experimental Rule',
        description: 'شرح القاعدة التجريبية',
        imageUrl: '/content/grammar/present-simple.jpg',
        questions: [],
      });

      const updated = getMergedGrammarTopics();
      expect(updated.some((t) => t.slug === 'new-grammar-rule')).toBe(true);

      // Delete custom lesson
      await customLessonsClient.deleteCustomLesson('new-grammar-rule');
      const afterDelete = getMergedGrammarTopics();
      expect(afterDelete.some((t) => t.slug === 'new-grammar-rule')).toBe(false);
    });
  });

  describe('uploadMediaToSupabase', () => {
    it('rejects files larger than 50MB', async () => {
      const largeFile = new File(['x'.repeat(100)], 'large-video.mp4', { type: 'video/mp4' });
      Object.defineProperty(largeFile, 'size', { value: 55 * 1024 * 1024 });

      const res = await uploadMediaToSupabase(largeFile);
      expect(res.url).toBe('');
      expect(res.error).toContain('50 ميجابايت');
    });
  });
});


