export const homePath = import.meta.env.BASE_URL;
export const catalogPath = `${homePath}exams/`;

export function examPath(exam) {
  return `${catalogPath}${exam.id}/`;
}
