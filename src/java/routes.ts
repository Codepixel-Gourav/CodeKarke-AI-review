export const courseHref = (courseId: string) => `#/${courseId}`
export const topicHref = (courseId: string, topicId: string) => `${courseHref(courseId)}/${topicId}`
