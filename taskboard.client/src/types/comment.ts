export interface CommentDto {
  id: number;
  cardId: number;
  authorId: number;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface CreateCommentRequest {
  content: string;
}
