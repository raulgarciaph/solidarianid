import { Injectable } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';

export interface CommentStreamItem {
  id: string;
  content: string;
  userId: string;
  username: string;
  timestamp: string;
}

@Injectable()
export class CommentsStreamService {
  private readonly communityStreams = new Map<
    string,
    Subject<CommentStreamItem>
  >();
  private readonly userStreams = new Map<string, Subject<CommentStreamItem>>();

  getCommunityStream(communityId: string): Observable<CommentStreamItem> {
    if (!this.communityStreams.has(communityId)) {
      this.communityStreams.set(communityId, new Subject<CommentStreamItem>());
    }
    return this.communityStreams.get(communityId)!.asObservable();
  }

  getUserStream(userId: string): Observable<CommentStreamItem> {
    if (!this.userStreams.has(userId)) {
      this.userStreams.set(userId, new Subject<CommentStreamItem>());
    }
    return this.userStreams.get(userId)!.asObservable();
  }

  publish(
    communityId: string,
    userId: string,
    comment: CommentStreamItem,
  ): void {
    this.communityStreams.get(communityId)?.next(comment);
    this.userStreams.get(userId)?.next(comment);
  }
}
