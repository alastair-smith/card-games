import type { Comment } from 'postcss';

/** A CSS comment's text on one line, without the leading asterisks */
export const commentText = (comment: Comment) =>
  comment.text
    .split('\n')
    .map((line) => line.replace(/^\s*\*\s?/, ''))
    .join(' ')
    .trim();
