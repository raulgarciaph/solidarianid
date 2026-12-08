import { gql } from '@apollo/client';

export const GET_COMMUNITIES = gql`
  query GetCommunities($page: Int, $limit: Int) {
    communities(page: $page, limit: $limit) {
      communities {
        id
        name
        description
        ubi
        creationYear
        bannerUrl
        active
        memberCount
      }
      page
      limit
      total
      totalPages
    }
  }
`;

export const GET_COMMUNITY = gql`
  query GetCommunity($id: ID!) {
    community(id: $id) {
      id
      name
      description
      ubi
      creationYear
      bannerUrl
      active
      memberCount
    }
  }
`;

export const CREATE_COMMUNITY = gql`
  mutation CreateCommunity($input: CreateCommunityInput!) {
    createCommunity(input: $input) {
      success
      message
    }
  }
`;

export const JOIN_COMMUNITY = gql`
  mutation JoinCommunity($communityId: ID!) {
    joinCommunity(communityId: $communityId) {
      success
      message
    }
  }
`;

export const LEAVE_COMMUNITY = gql`
  mutation LeaveCommunity($communityId: ID!) {
    leaveCommunity(communityId: $communityId) {
      success
      message
    }
  }
`;

export const GET_COMMUNITY_MEMBERS = gql`
  query GetCommunityMembers($communityId: ID!) {
    communityMembers(communityId: $communityId) {
      id
      username
      isAdmin
    }
  }
`;

export const GET_COMMUNITY_CAUSES = gql`
  query GetCommunityCauses($communityId: ID!) {
    communityCauses(communityId: $communityId) {
      id
      name
      description
      ubi
      objectives
      ods
      status
      deadline
      contributorCount
    }
  }
`;

export const ADD_CAUSE = gql`
  mutation AddCause($communityId: ID!, $input: CreateCauseInput!) {
    addCause(communityId: $communityId, input: $input) {
      id
      name
      description
      status
    }
  }
`;

export const GET_CAUSE_ACTIONS = gql`
  query GetCauseActions($communityId: ID!, $causeId: ID!) {
    causeActions(communityId: $communityId, causeId: $causeId) {
      id
      name
      description
      ubi
      type
      startDate
      endDate
      participantCount
    }
  }
`;

export const JOIN_ACTION = gql`
  mutation JoinAction($communityId: ID!, $causeId: ID!, $actionId: ID!) {
    joinAction(
      communityId: $communityId
      causeId: $causeId
      actionId: $actionId
    ) {
      success
      message
    }
  }
`;

export const GET_COMMUNITY_STATS = gql`
  query GetCommunityStats {
    communityStats {
      communities
      causes
      actions
      members
    }
  }
`;

export const GET_MY_COMMUNITIES = gql`
  query MyCommunities {
    myCommunities {
      id
      name
      description
    }
  }
`;

export const REMOVE_MEMBER = gql`
  mutation RemoveMember($communityId: ID!, $memberId: ID!) {
    removeMember(communityId: $communityId, memberId: $memberId) {
      success
      message
    }
  }
`;
