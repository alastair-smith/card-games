import type { Comment } from 'postcss';

export const commentText = (comment: Comment) =>
  comment.text
    .split('\n')
    .map((line) => line.replace(/^\s*\*\s?/, ''))
    .join(' ')
    .trim();
