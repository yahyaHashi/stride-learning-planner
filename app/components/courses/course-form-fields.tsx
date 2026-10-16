'use client';

import { fields } from '@/lib/community/model';
import { useState } from 'react';
import type { LearningCourse } from '@/lib/learning/model';
import { learningPlatforms as platforms } from '@/lib/learning/platforms';

export function CourseFormFields({ course }: { course?: LearningCourse }) {
  const original = course?.platform ?? 'Coursera';
  const [platform, setPlatform] = useState(platforms.includes(original) ? original : '__other__');

  return <>
    <div className="field"><label htmlFor="course-field">Course field (optional)</label><select id="course-field" name="field" defaultValue={course?.field??''}><option value="">Not specified</option>{fields.map(field=><option key={field}>{field}</option>)}</select><p className="field-help">Future learning XP can appear in this field’s standings.</p></div>
    <div className="field">
      <label htmlFor="course-title">Course name</label>
      <input id="course-title" name="title" defaultValue={course?.title ?? ''} required maxLength={200} placeholder="e.g. Introduction to Python" autoComplete="off" />
    </div>
    <div className="field">
      <label htmlFor="course-platform">Learning platform</label>
      <select id="course-platform" name="platform_choice" value={platform} onChange={event => setPlatform(event.target.value)} required>
        {platforms.map(name => <option key={name} value={name}>{name}</option>)}
        <option value="__other__">Other platform</option>
      </select>
      {platform === '__other__' && <div className="course-other-platform">
        <label htmlFor="course-platform-other">Platform name</label>
        <input id="course-platform-other" name="platform" defaultValue={platforms.includes(original) ? '' : original} required maxLength={80} placeholder="e.g. Your university or learning website" autoComplete="off" />
      </div>}
    </div>
    <div className="field">
      <label htmlFor="course-url">Course link <span className="course-field-optional">(optional)</span></label>
      <input id="course-url" name="url" type="url" defaultValue={course?.url ?? ''} placeholder="https://…" maxLength={2000} aria-describedby="course-url-help" autoComplete="url" spellCheck={false} />
      <p id="course-url-help" className="field-help">Paste the course page link so you can return to it easily.</p>
    </div>
  </>;
}
