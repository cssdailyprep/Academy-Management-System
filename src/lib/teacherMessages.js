import { WEEKDAYS, fmtTime, normalize } from './constants.js';
import { formatWeeklyHours, getTeacherStudentsAndClasses } from './syncEngine.js';

function matchTeacher(data, teacherName) {
  const query = normalize(teacherName);
  if (!query) return null;
  return (data?.teachers || []).find((teacher) => normalize(teacher.name) === query) || null;
}

export function buildTeacherInfoText(data, teacherName, { profile = true, classes = true, includeCourses = true } = {}) {
  const teacher = matchTeacher(data, teacherName);
  if (!teacher || (!profile && !classes)) return '';

  const parts = [];
  if (profile) {
    const hours = formatWeeklyHours(teacher);
    parts.push([
      `*Teacher profile — ${teacher.name}*`,
      teacher.subjects ? `Subjects: ${teacher.subjects}` : '',
      teacher.languages ? `Languages: ${teacher.languages}` : '',
      hours ? `Working hours (PKT): ${hours}` : 'Working hours: Flexible (no fixed hours saved)',
    ].filter(Boolean).join('\n'));
  }

  if (classes) {
    const details = getTeacherStudentsAndClasses(teacher, data);
    const order = new Map(WEEKDAYS.map((day, index) => [day, index]));
    const rows = [...details.slots].sort((a, b) =>
      (order.get(a.weekday) ?? 99) - (order.get(b.weekday) ?? 99) ||
      String(a.time || '').localeCompare(String(b.time || '')) ||
      String(a.studentDisplayName || a.studentName || '').localeCompare(String(b.studentDisplayName || b.studentName || ''))
    );
    const schedule = rows.length
      ? rows.map((slot) => {
          const student = slot.studentDisplayName || slot.studentName || 'Student';
          const studentRecord = (details.students || []).find((item) =>
            (slot.studentId && item.id === slot.studentId) || normalize(item.name) === normalize(student)
          );
          const course = includeCourses && studentRecord?.course ? ` — ${studentRecord.course}` : '';
          return `- ${slot.weekday || 'Day'}${slot.time ? `, ${fmtTime(slot.time)}` : ''}: ${student}${course}`;
        })
      : ['No weekly classes are currently assigned.'];
    parts.push([`*Weekly classes — ${teacher.name}*`, ...schedule].join('\n'));
  }

  return parts.join('\n\n').trim();
}
