import { gql } from '@apollo/client';

export const GET_COMMUNITY_COMMENTS = gql`
  query GetCommunityComments($communityId: ID!, $limit: Int, $offset: Int) {
    communityComments(
      communityId: $communityId
      limit: $limit
      offset: $offset
    ) {
      id
      content
      username
      userID
      timestamp
    }
  }
`;

export const SEND_COMMENT = gql`
  mutation SendComment($communityId: ID!, $content: String!) {
    sendComment(input: { communityId: $communityId, content: $content }) {
      id
      content
      username
      userID
      timestamp
    }
  }
`;

export const GET_USER_COMMENTS = gql`
  query GetUserComments($userId: ID!, $limit: Int, $offset: Int) {
    userComments(userId: $userId, limit: $limit, offset: $offset) {
      id
      content
      username
      userID
      timestamp
    }
  }
`;

export const COMMUNITY_COMMENT_ADDED = gql`
  subscription CommunityCommentAdded($communityId: ID!) {
    communityCommentAdded(communityId: $communityId) {
      id
      content
      username
      userID
      timestamp
    }
  }
`;
